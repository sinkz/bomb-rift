#pragma once
// Geometry is authored in a right-handed, Y-up bind pose. +Z faces the audience.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <string>
#include <vector>
#include <optional>
#include <numbers>
#include <span>
#include <map>
#include <stdexcept>
#include <functional>
#include <utility>
#include <format>
#include <iostream>
#include <filesystem>
#include <fstream>

namespace forge {
using std::array;
using std::vector;
using std::string;
using std::sin, std::cos, std::sqrt, std::abs, std::pow, std::max, std::min;
constexpr double pi=std::numbers::pi, tau=pi*2;
constexpr array sides{-1.,1.};
struct V {
    double x{}, y{}, z{};
    constexpr V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
    constexpr V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
    constexpr V operator-() const {return {-x,-y,-z};}
    constexpr V operator*(double k) const {return {x*k,y*k,z*k};}
    constexpr V operator/(double k) const {return *this*(1/k);}
    constexpr double dot(V b) const {return x*b.x+y*b.y+z*b.z;}
    constexpr V cross(V b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    double len() const {return sqrt(dot(*this));}
    V unit() const {auto n=len();return n>1e-10?*this/n:V{};}
    V reject(V axis) const {return *this-axis*dot(axis);}
    constexpr bool operator==(const V& b) const = default;
};
constexpr V X{1,0,0},Y{0,1,0},Z{0,0,1},one{1,1,1};
V lerp(V a,V b,double t){return a+(b-a)*t;}
double clamp(double t){return std::clamp(t,0.,1.);}
double ease(double u){u=clamp(u);return u*u*(3-2*u);}
double spow(double v,double k){return std::copysign(pow(abs(v),k),v);}
struct Q {
    double x{},y{},z{},w{1};
    Q operator*(Q b) const {
        return {w*b.x+x*b.w+y*b.z-z*b.y,w*b.y+y*b.w+z*b.x-x*b.z,
                w*b.z+z*b.w+x*b.y-y*b.x,w*b.w-x*b.x-y*b.y-z*b.z};
    }
    V operator*(V v) const {V a{x,y,z};return v+a.cross(v*w+a.cross(v))*2;}
    Q inv()const{return {-x,-y,-z,w};}
    double dot(Q b)const{return w*b.w+x*b.x+y*b.y+z*b.z;}
    Q unit()const{auto k=sqrt(dot(*this));return {x/k,y/k,z/k,w/k};}
};
Q turn(V axis,double angle){V p=axis.unit()*sin(angle/2);return {p.x,p.y,p.z,cos(angle/2)};}
Q rx(double a){return turn(X,a);}
Q ry(double a){return turn(Y,a);}
Q rz(double a){return turn(Z,a);}
Q aim(V from,V to){
    V a=from.unit(),b=to.unit(),c=a.cross(b);
    if(a.dot(b)<-.99999999)return turn(abs(a.x)<.95?X.reject(a):Z.reject(a),pi);
    return Q{c.x,c.y,c.z,1+a.dot(b)}.unit();
}
struct Frame {
    V p{};Q q{};
    V at(V v={}) const{return p+q*v;}
    Frame operator*(const Frame& other) const{return {at(other.p),q*other.q};}
};
struct Pose{V p;Q q;V s=one;};
struct Joint{string name;int parent;V pivot;bool hidden;};
struct Rig{
    vector<Joint> joints;
    int add(string name,int parent,V pivot,bool hidden=false){
        if(joints.size()>=255 || parent>=int(joints.size()))throw std::runtime_error("Invalid skeleton");
        for(auto& j:joints)if(j.name==name)throw std::runtime_error("Duplicate bone "+name);
        joints.push_back({name,parent,pivot,hidden});return int(joints.size())-1;
    }
    vector<Pose> bind()const{
        vector<Pose> p;
        for(auto& j:joints)p.push_back({j.pivot-(j.parent<0?V{}:joints[j.parent].pivot),{},j.hidden?V{}:one});
        return p;
    }
};
using Color=uint32_t;
enum Finish{stone,alloy,silk,gloss,beacon,flare,finishCount};
struct Paint{
    Color rgb;Finish finish;double light;
    constexpr Paint(Color c,Finish f=stone,double gain=1):rgb(c),finish(f),light(gain){}
    Paint tint(double k) const {return {rgb,finish,light*k};}
};
Paint metal(Color c){return {c,alloy};}
Paint enamel(Color c){return {c,gloss};}
Paint fabric(Color c){return {c,silk};}
Paint lit(Color c){return {c,beacon};}
Paint hot(Color c){return {c,flare};}
struct Vertex {V pos,n;Paint fill;uint8_t joint;};
struct Row {double y,x,z=0,ox=0,oz=0,shade=1;};
struct Knot {V pos;double r,h=0,shade=1;};
struct Brush {
    Rig rig;
    vector<Vertex> verts;
    array<vector<uint32_t>,finishCount> faces;
    int bone=0;
    Frame frame{};
    // Selecting a bone never moves the drawing origin. Only an explicit
    // placement changes the local coordinate system.
    int joint(string name,int parent,V pivot,bool hidden=false){
        return bone=rig.add(name,parent,frame.at(pivot),hidden);
    }
    template<class Fn> void place(V v,Q q,Fn fn){
        Frame before=frame;frame=frame*Frame{v,q};fn();frame=before;
    }
    uint32_t put(V p,V n,Paint c){
        if(!std::isfinite(p.dot(p))||!std::isfinite(n.dot(n))||n.len()<.999)
            throw std::runtime_error("Non-finite vertex or degenerate normal");
        verts.push_back({frame.at(p),frame.q*n,c,uint8_t(bone)});
        return uint32_t(verts.size()-1);
    }
    void tri(uint32_t a,uint32_t b,uint32_t c){
        const V u=verts[b].pos-verts[a].pos,v=verts[c].pos-verts[a].pos;
        if(u.cross(v).dot(u.cross(v))<1e-18) return;
        auto& f=faces[verts[a].fill.finish];f.insert(f.end(),{a,b,c});
    }
    void facet(Paint c,V a,V b,V d){
        V n=(b-a).cross(d-a).unit(); if(n.len()<.1)return;
        auto i=put(a,n,c);put(b,n,c);put(d,n,c);tri(i,i+1,i+2);
    }
    void quad(Paint c,V a,V b,V d,V e){
        V n=(d-a).cross(e-b).unit(); if(n.len()<.1)return;
        auto i=put(a,n,c);put(b,n,c);put(d,n,c);put(e,n,c);
        tri(i,i+1,i+2);tri(i,i+2,i+3);
    }
    using Ring=vector<V>;
    void cap(Paint c,const Ring& row,bool reverse){
        V ctr{};for(auto p:row)ctr=ctr+p;ctr=ctr/double(row.size());
        V n=(row[0]-ctr).cross(row[1]-ctr).unit();if(n.len()<.1)return;
        if(reverse)n=-n;
        auto k=put(ctr,n,c);for(auto v:row)put(v,n,c);
        for(unsigned j=0;j<row.size();j++){
            unsigned a=k+1+j,b=k+1+(j+1)%row.size();
            if(reverse)std::swap(a,b);
            tri(k,a,b);
        }
    }
    void skin(Paint c,const vector<Ring>& rows,const vector<double>& shade,
              bool caps=true,bool smooth=true,bool loop=false){
        const int m=int(rows.size()),n=int(rows[0].size());
        if(m<2||n<3) throw std::runtime_error("Malformed loft");
        auto at=[&](int j,int i)->V{return rows[loop?(j+m)%m:std::clamp(j,0,m-1)][(i+n)%n];};
        const auto base=uint32_t(verts.size());
        if(smooth)for(int j=0;j<m;j++)for(int i=0;i<n;i++){
            V b=at(j,i);
            V along=(at(j+1,i)-b).unit()+(b-at(j-1,i)).unit();
            V across=(at(j,i+1)-b).unit()+(b-at(j,i-1)).unit();
            V normal=along.cross(across).unit();
            if(normal.len()<.1)normal=(at(j+1,i)-at(j-1,i)).cross(at(j,i+1)-at(j,i-1)).unit();
            put(b,normal,c.tint(shade[j]));
        }
        for(int j=0;j<m-!loop;j++){
            int k=(j+1)%m;
            for(int i=0;i<n;i++){
                int l=(i+1)%n;
                if(smooth){
                    tri(base+j*n+i,base+k*n+i,base+k*n+l);
                    tri(base+j*n+i,base+k*n+l,base+j*n+l);
                }else quad(c.tint((shade[j]+shade[k])*.5),at(j,i),at(k,i),at(k,l),at(j,l));
            }
        }
        if(caps&&!loop){cap(c.tint(shade.front()),rows.front(),false);cap(c.tint(shade.back()),rows.back(),true);}
    }
    // Section profile. A power below one makes squarer sections.
    void loft(Paint c,V o,vector<Row> sections,int n=16,double power=1,Q q={},bool smooth=true,bool caps=true){
        vector<Ring> rows;vector<double> shade;
        for(auto s:sections){
            Ring line;for(int i=0;i<n;i++){
                double a=tau*(i+.5)/n;
                line.push_back(o+q*V{s.ox+s.x*spow(cos(a),power),s.y,s.oz+(s.z?s.z:s.x)*spow(sin(a),power)});
            }
            rows.push_back(line);shade.push_back(s.shade);
        }
        skin(c,rows,shade,caps,smooth);
    }
    void orb(Paint c,V o,V r,Q q={},int n=14,int bands=9,double shape=1,bool round=true){
        vector<Row> rows;
        for(int i=0;i<=bands;i++){
            const double a=(pi-.095)*(double(i)/bands-.5),s=spow(sin(a),shape),f=pow(cos(a),shape);
            rows.push_back({s*r.y,f*r.x,f*r.z,0,0,.91+.09*s});
        }
        loft(c,o,rows,n,shape,q,round);
    }
    void ball(Paint c,V o,double r,int n=10){orb(c,o,{r,r,r},{},n,n/2+1);}
    void block(Paint c,V o,V half,Q q={},double bevel=.18,int n=12){
        const double h=half.y,x=half.x,z=half.z;
        double s=min({h,x,z})*bevel;
        loft(c,o,{{-h,x-s,z-s,0,0,.66},{s-h,x,z,0,0,.86},{h-s,x,z},{h,x-s,z-s,0,0,1.1}},n,.26,q,false);
    }
    void rod(Paint c,V a,V b,double r,double endR=-1,int n=12,bool smooth=true){
        V d=b-a;double h=d.len();if(h<1e-7)return;
        loft(c,a,{{0,r,0,0,0,.88},{h,endR<0?r:max(.0003,endR)}},n,1,aim(Y,d),smooth);
    }
    void barrel(Paint c,V a,V b,double r,double endR=-1,int n=12){
        if(endR<0)endR=r;
        V d=b-a;double h=d.len(),s=min({r,endR,h})*.14;
        loft(c,a,{{0,r-s,0,0,0,.69},{s,r},{h-s,endR},{h,endR-s,0,0,0,1.05}},n,1,aim(Y,d));
    }
    // Tubular path with a parallel-transported cross section. A second
    // radius creates blade, plume and cloth profiles instead of round pipes.
    void sweep(Paint c,const vector<Knot>& path,int n=10,V hint=X,bool round=true,bool close=true){
        vector<Ring> rows;vector<double> shade;
        V axis=hint;
        for(int j=0,m=int(path.size());j<m;j++){
            auto [p,r,h,k]=path[j];
            V advance=(p-path[max(0,j-1)].pos).unit()+(path[min(m-1,j+1)].pos-p).unit();
            V y=advance.unit(),x=axis.reject(y).unit();
            if(x.len()<.1)x=(abs(y.z)>.91?X:Z).reject(y).unit();
            V z=x.cross(y).unit();axis=x;
            Ring line;
            for(int i=0;i<n;i++){
                double a=tau*i/n;
                line.push_back(p+x*(max(.0004,r)*cos(a))+z*(max(.0004,h?h:r)*sin(a)));
            }
            rows.push_back(line);shade.push_back(k);
        }
        skin(c,rows,shade,close,round);
    }
    void wire(Paint c,const vector<V>& points,double r,int n=8){
        vector<Knot> row;for(auto p:points)row.push_back({p,r});sweep(c,row,n);
    }
    void ring(Paint c,V o,double radius,double tube,Q q={},double stretch=1,int n=28,int steps=7){
        vector<Ring> rows;
        for(int i=0;i<n;i++){
            double a=tau*i/n;V e{cos(a),sin(a),0},p{radius*e.x,radius*e.y*stretch,0};
            Ring row;
            for(int j=0;j<steps;j++){
                double b=tau*j/steps;
                row.push_back(o+q*(p+e*(tube*cos(b))+Z*(tube*sin(b))));
            }
            rows.push_back(row);
        }
        skin(c,rows,vector<double>(n,1),false,true,true);
    }
    // Convex, bevelled applique. The given contour lies on the front face.
    void plate(Paint c,vector<V> p,double depth=.045,double bevel=.12,V normal=Z){
        V ctr{};for(V a:p)ctr=ctr+a;ctr=ctr/double(p.size());
        V n=normal.unit();
        if((p.front()-ctr).cross(p[1]-ctr).dot(n)<0)std::reverse(p.begin(),p.end());
        for(int i=0,m=int(p.size());i<m;i++){
            V a=p[i],b=p[(i+1)%m],a1=lerp(a,ctr,bevel),b1=lerp(b,ctr,bevel);
            V a2=a-n*(depth*.35),b2=b-n*(depth*.35),a3=a-n*depth,b3=b-n*depth;
            facet(c,a1,b1,ctr);quad(c.tint(1.16),a2,b2,b1,a1);
            quad(c.tint(.56),a3,b3,b2,a2);facet(c.tint(.64),b3,a3,ctr-n*depth);
        }
    }
    void jewel(Paint c,V o,V size,Q q={},int n=4){
        vector<V> rim;
        for(int j=0;j<n;j++){
            double t=tau*j/n;rim.push_back(o+q*V{size.x*cos(t),size.y*sin(t),0});
        }
        for(int j=0;j<n;j++){
            V a=rim[j],b=rim[(j+1)%n];
            facet(c.tint(.76+.25*sin((j+.5)*tau/n)),a,b,o+q*(Z*size.z));
            facet(c.tint(.52),b,a,o-q*Z*(size.z*.66));
        }
    }
    void bolt(Paint c,V p,double r,Q q={}){
        V d=q*Z;
        barrel(c.tint(.52),p-d*r*.31,p+d*r*.2,r,-1,8);
        rod(c,p+d*r*.19,p+d*r*.47,r*.75,r*.56,6,false);
    }
};
constexpr Q frontQ{.7071067811865475,0,0,.7071067811865476};
constexpr Color black=0x0e1022,ivory=0xfff3c4;
const Paint gold=metal(0xf5b341),rim=metal(0xffe298),bronze=metal(0xae6134);
string suffix(double s){return s<0?"L":"R";}
} // namespace forge
