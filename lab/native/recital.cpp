#include "loud.hpp"
#include "briarok.hpp"
#include "fulgra.hpp"
#include "nivor.hpp"

namespace forge {
// Use the very same sculptures and Solo curves as the arena. The character's
// torso is the camera's business now. Keep the instrument in Recital space.
void exportInstrument(int id, const std::filesystem::path& folder) {
    constexpr array sculpt{bells,guitar,harp,drums,decks,organ};
    constexpr array names{"bell","guitar","harp","drum","disc","organ"};
    Character player(id);
    sculpt[id](player);
    Brush prop;
    const auto& joints=player.rig.joints;
    vector<int> jointMap(joints.size(),-1);
    jointMap[player.stage]=prop.joint("Recital",-1,{});
    for (size_t i=player.stage+1;i<joints.size();++i) {
        const auto& j=joints[i];
        // Grip children include Nivor's fingers. Shoulders are weighted to
        // Recital itself. Neither belongs to an unattended instrument.
        if (j.parent<0 || jointMap[j.parent]<0 || j.name.starts_with("Playing") ||
            j.name.starts_with("Grip")) continue;
        jointMap[i]=prop.joint(j.name,jointMap[j.parent],j.pivot);
    }
    vector<int> vertexMap(player.verts.size(),-1);
    for (size_t i=0;i<player.verts.size();++i) {
        auto vertex=player.verts[i];
        int joint=jointMap[vertex.joint];
        if (joint<=0) continue;
        vertex.joint=uint8_t(joint);
        vertexMap[i]=int(prop.verts.size());
        prop.verts.push_back(vertex);
    }
    for (int f=0;f<finishCount;f++) {
        const auto& indices=player.faces[f];
        for (size_t k=0;k<indices.size();k+=3) {
            int a=vertexMap[indices[k]], b=vertexMap[indices[k+1]], c=vertexMap[indices[k+2]];
            if ((a<0)!=(b<0) || (a<0)!=(c<0)) throw std::runtime_error("Mixed grip triangle");
            if (a>=0) prop.faces[f].insert(prop.faces[f].end(),{uint32_t(a),uint32_t(b),uint32_t(c)});
        }
    }
    GLB file(prop);
    file.shape(player.spec.pulse,player.spec.edge);
    file.clip("Solo",960./charts[id].bpm,60,[&](auto& frame,double u) {
        auto pose=player.rig.bind();
        player.concert(pose,Beat(u,id));
        for (size_t i=0;i<joints.size();++i)
            if (jointMap[i]>0) frame[jointMap[i]]=pose[i];
    },64);
    file.write(folder/(string(names[id])+".glb"),names[id]);
}
}

int main(int argc,char** argv) try {
    if (argc!=2) throw std::runtime_error("recital <output directory>");
    std::filesystem::create_directories(argv[1]);
    for (int i=0;i<int(forge::cast.size());i++) forge::exportInstrument(i,argv[1]);
} catch(const std::exception& error) {
    std::cerr<<error.what()<<'\n';
    return 1;
}
