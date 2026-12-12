#pragma once
#include "sculpt.hpp"
#include <bit>
#include <cstring>
#include <sstream>

// Small glTF 2.0 writer for rigid-weight character rigs. Each finish has a
// separate primitive. The instrument and combat joints share one skeleton.
namespace forge {
using Bytes=vector<uint8_t>;
string num(double v){
    if(!std::isfinite(v))throw std::runtime_error("Non-finite GLB number");
    // Accessor extrema must round-trip to the same IEEE 754 float as BIN.
    return std::format("{}",float(v));
}
string list(const vector<string>& a){
    string s="[";for(auto& v:a){if(s.size()>1)s+=',';s+=v;}return s+"]";
}
string vec(V p){return "["+num(p.x)+","+num(p.y)+","+num(p.z)+"]";}
string quote(const string& s){
    if(s.find_first_of("\"\\\n\r\t")!=string::npos)throw std::runtime_error("Unsafe node name");
    return "\""+s+"\"";
}
template<class T>void append(Bytes& bytes,const T& value){
    static_assert(std::is_trivially_copyable_v<T> && std::endian::native==std::endian::little);
    auto b=reinterpret_cast<const uint8_t*>(&value);
    bytes.insert(bytes.end(),b,b+sizeof(T));
}
inline double linear(double u){return u<=.04045?u/12.92:pow((u+.055)/1.055,2.4);}
V rgb(Color c){return {linear((c>>16&255)/255.),linear((c>>8&255)/255.),linear((c&255)/255.)};}
struct Packed{
    float pos[3],normal[3];
    uint16_t color[4];
    uint8_t bones[4],weight[4];
};
static_assert(sizeof(Packed)==40);
Packed pack(Vertex v){
    auto byte=[](double k){return uint16_t(std::round(clamp(k)*65535));};
    auto c=rgb(v.fill.rgb)*v.fill.light;
    return {{float(v.pos.x),float(v.pos.y),float(v.pos.z)},
            {float(v.n.x),float(v.n.y),float(v.n.z)},
            {byte(c.x),byte(c.y),byte(c.z),65535},{v.joint,0,0,0},{255,0,0,0}};
}
struct GLB{
    const Brush& brush;
    Bytes bin;
    vector<string> views,access,materials,animations,primitives;
    explicit GLB(const Brush& b):brush(b){}
    void align(){while(bin.size()%4)bin.push_back(0);}
    string view(size_t start,const string& flags=""){
        auto id=std::to_string(views.size());
        views.push_back("{\"buffer\":0,\"byteOffset\":"+std::to_string(start)+",\"byteLength\":"+
            std::to_string(bin.size()-start)+flags+"}");
        align();return id;
    }
    string accessor(const string& v,string type,int comp,size_t count,size_t offset=0,string opts=""){
        auto id=std::to_string(access.size());
        access.push_back("{\"bufferView\":"+v+",\"type\":"+quote(type)+",\"componentType\":"+
            std::to_string(comp)+",\"count\":"+std::to_string(count)+",\"byteOffset\":"+std::to_string(offset)+opts+"}");
        return id;
    }
    template<class T>string data(const vector<T>& samples,string type,string opts=""){
        size_t start=bin.size();
        for(const T& item:samples)append(bin,item);
        return accessor(view(start),type,5126,samples.size(),0,opts);
    }
    void shape(Color light,Color secondary){
        static constexpr array names{"Mineral","ChasedMetal","Velvet","Lacquer","Pulse","Fire"};
        constexpr double rough[]={.64,.31,.74,.27,.28,.34},metallic[]={.12,.67,.02,.27,.21,.12};
        for(int f=0;f<finishCount;f++){
            if(brush.faces[f].empty())continue;
            uint32_t id=uint32_t(materials.size());
            V glow=f==beacon?rgb(light)*.72:f==flare?rgb(secondary)*.83:V{};
            materials.push_back("{\"name\":"+quote(names[f])+",\"pbrMetallicRoughness\":{\"roughnessFactor\":"+
                num(rough[f])+",\"metallicFactor\":"+num(metallic[f])+"},\"emissiveFactor\":"+vec(glow)+"}");
            V lo{99,99,99},hi{-99,-99,-99};
            size_t start=bin.size(),count=0;
            vector<int> ids(brush.verts.size(),-1);
            vector<uint32_t> indices;
            for(auto i:brush.faces[f]){
                if(ids.at(i)<0){
                    const auto& v=brush.verts.at(i);
                    ids.at(i)=int(count++);
                    const V p=v.pos;
                    lo={min(lo.x,p.x),min(lo.y,p.y),min(lo.z,p.z)};
                    hi={max(hi.x,p.x),max(hi.y,p.y),max(hi.z,p.z)};
                    append(bin,pack(v));
                }
                indices.push_back(ids[i]);
            }
            auto v=view(start,",\"target\":34962,\"byteStride\":40");
            string norm=",\"normalized\":true";
            auto pos=accessor(v,"VEC3",5126,count,0,",\"min\":"+vec(lo)+",\"max\":"+vec(hi));
            auto n=accessor(v,"VEC3",5126,count,12);
            auto col=accessor(v,"VEC4",5123,count,24,norm);
            auto joints=accessor(v,"VEC4",5121,count,32);
            auto w=accessor(v,"VEC4",5121,count,36,norm);
            start=bin.size();
            for(uint32_t i:indices){
                if(count<65535)append(bin,uint16_t(i));else append(bin,i);
            }
            auto idx=accessor(view(start,",\"target\":34963"),"SCALAR",count<65535?5123:5125,indices.size());
            primitives.push_back("{\"indices\":"+idx+",\"material\":"+std::to_string(id)+
                ",\"attributes\":{\"POSITION\":"+pos+",\"NORMAL\":"+n+",\"COLOR_0\":"+col+
                ",\"JOINTS_0\":"+joints+",\"WEIGHTS_0\":"+w+"}}");
        }
    }
    // Only the Y row of the world transform is needed for contact with the
    // floor. Measure the actual posed support point, ignoring hidden joints.
    void floorContact(vector<Pose>& pose)const{
        struct Height{V row;double y;};
        array<Height,256> world;
        for(size_t i=0;i<pose.size();i++){
            const int parent=brush.rig.joints[i].parent;
            const auto [up,y]=parent<0?Height{Y,0}:world[parent];
            const auto& [p,q,s]=pose[i];
            auto n=q.inv()*up;
            world[i]={{n.x*s.x,n.y*s.y,n.z*s.z},y+up.dot(p)};
        }
        double lowest=0;
        for(const auto& v:brush.verts){
            const auto& [n,y]=world[v.joint];
            if(n==V{})continue;
            lowest=min(lowest,y+n.dot(v.pos-brush.rig.joints[v.joint].pivot));
        }
        pose.front().p.y-=lowest;
    }
    // Emit only changing tracks or constant overrides of the bind pose.
    // Quaternion signs are made continuous across the full circular path.
    template<class Fn>void clip(string name,double duration,int frequency,Fn sample,int grid=1){
        auto bind=brush.rig.bind();
        int steps=grid*int(std::ceil(frequency*duration/grid));
        vector<vector<Pose>> frames;
        vector<float> times;
        for(int i=0;i<=steps;i++){
            auto pose=bind;double u=double(i)/steps;
            sample(pose,u);
            for(size_t j=0;j<pose.size();j++){
                auto& v=pose[j];v.q=v.q.unit();
                if(i&&v.q.dot(frames.back()[j].q)<0)v.q={-v.q.x,-v.q.y,-v.q.z,-v.q.w};
                if(!std::isfinite(v.q.w+v.p.x+v.p.y+v.p.z+v.s.x+v.s.y+v.s.z))
                    throw std::runtime_error("Non-finite animation "+name);
            }
            floorContact(pose);
            frames.push_back(std::move(pose));times.push_back(float(u*duration));
        }
        string input=data(times,"SCALAR",",\"min\":[0],\"max\":["+num(times.back())+"]");
        string ends;
        vector<string> samplers,channels;
        for(size_t j=0;j<bind.size();j++){
            auto track=[&]<size_t N>(string target,array<float,N> base,auto read){
                vector<array<float,N>> keys;
                bool changing=false;
                auto different=[](auto a,auto b){
                    for(size_t k=0;k<N;k++)if(abs(a[k]-b[k])>1e-6)return true;
                    return false;
                };
                for(auto& frame:frames){
                    auto a=read(frame[j]);keys.push_back(a);
                    changing=changing||different(keys.front(),a);
                }
                if(!changing){
                    if(!different(keys.front(),base))return;
                    if(ends.empty())ends=data(vector<float>{0,times.back()},"SCALAR",",\"min\":[0],\"max\":["+num(times.back())+"]");
                    keys.resize(2);
                }
                string out=data(keys,N==3?"VEC3":"VEC4");
                channels.push_back("{\"sampler\":"+std::to_string(samplers.size())+
                    ",\"target\":{\"node\":"+std::to_string(j)+",\"path\":"+quote(target)+"}}");
                samplers.push_back("{\"input\":"+(changing?input:ends)+",\"output\":"+out+"}");
            };
            auto pos=[](Pose a){return array{float(a.p.x),float(a.p.y),float(a.p.z)};};
            auto rot=[](Pose a){return array{float(a.q.x),float(a.q.y),float(a.q.z),float(a.q.w)};};
            auto sc=[](Pose a){return array{float(a.s.x),float(a.s.y),float(a.s.z)};};
            track("translation",pos(bind[j]),pos);
            track("rotation",rot(bind[j]),rot);
            track("scale",sc(bind[j]),sc);
        }
        animations.push_back("{\"name\":"+quote(name)+",\"samplers\":"+list(samplers)+",\"channels\":"+list(channels)+"}");
    }
    void write(const std::filesystem::path& path,string name){
        auto& joints=brush.rig.joints;
        auto bind=brush.rig.bind();
        vector<string> nodes,ids;
        vector<array<float,16>> inverse;
        for(int j=0;j<int(joints.size());j++){
            const auto& bone=joints[j];
            const V p=-bone.pivot;
            inverse.push_back({1,0,0,0,0,1,0,0,0,0,1,0,float(p.x),float(p.y),float(p.z),1});
            ids.push_back(std::to_string(j));
            vector<string> children;
            for(int k=j+1;k<int(joints.size());k++)if(joints[k].parent==j)children.push_back(std::to_string(k));
            nodes.push_back("{\"name\":"+quote(bone.name)+",\"translation\":"+vec(bind[j].p)+
                (children.empty()?"":",\"children\":"+list(children))+
                (bone.hidden?",\"scale\":[0,0,0]":"")+"}");
        }
        nodes.push_back("{\"name\":"+quote(name)+",\"skin\":0,\"mesh\":0}");
        string ibm=data(inverse,"MAT4");
        string json="{\"asset\":{\"version\":\"2.0\",\"generator\":\"Bomb Rift / C++26\"},\"scene\":0,\"scenes\":[{\"nodes\":[0,"+
            std::to_string(joints.size())+"]}],\"nodes\":"+list(nodes)+",\"meshes\":[{\"name\":"+quote(name)+
            ",\"primitives\":"+list(primitives)+"}],\"skins\":[{\"skeleton\":0,\"joints\":"+list(ids)+
            ",\"inverseBindMatrices\":"+ibm+"}],\"animations\":"+list(animations)+",\"materials\":"+list(materials)+
            ",\"accessors\":"+list(access)+",\"bufferViews\":"+list(views)+",\"buffers\":[{\"byteLength\":"+
            std::to_string(bin.size())+"}]}";
        while(json.size()%4)json+=' ';
        std::ofstream output(path,std::ios::binary);
        auto word=[&](uint32_t u){output.write(reinterpret_cast<const char*>(&u),sizeof(u));};
        word(0x46546C67);word(2);word(uint32_t(28+json.size()+bin.size()));
        word(uint32_t(json.size()));word(0x4e4f534a);output<<json;
        word(uint32_t(bin.size()));word(0x004e4942);output.write((const char*)bin.data(),bin.size());
        output.close();
        if(!output)throw std::runtime_error("Cannot write "+path.string());
        size_t nt=0;for(auto& f:brush.faces)nt+=f.size()/3;
        std::cout<<std::format("{:9}  {:>3} joints  {:>6} triangles  {} clips  {:.2f} MB\n",
            name,joints.size(),nt,animations.size(),std::filesystem::file_size(path)/1.e6);
    }
};
}
