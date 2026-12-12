#include "armour.hpp"
#include "gauntlets.hpp"
#include "regalia.hpp"
#include "spark-tailor.hpp"
#include "spark-motion.hpp"
#include "spark-insignia.hpp"
#include "spark-gear.hpp"
#include "horde-ground.hpp"
#include "horde-shell.hpp"
#include "horde-sky.hpp"
#include "horde-traps.hpp"

using namespace forge;
int main(int argc,char** argv) try {
    if(argc<2)throw std::runtime_error("campaign <output directory> [actor...]");
    const std::filesystem::path out=argv[1];
    std::filesystem::create_directories(out);
    int count=0;
    const auto selected=[&](string name){
        return argc==2||std::find(argv+2,argv+argc,name)!=argv+argc;
    };
    for(int i=0;i<int(alloys.size());i++){
        if(!selected(alloys[i].name))continue;
        Warden w(i);
        w.body();w.helm();w.fists();w.regalia();
        w.save(out);
        ++count;
    }
    if(selected("spark")){
        Spark hero;
        hero.makeHead();hero.jacket();hero.gloves();hero.clothEnds();hero.insignia();hero.outfit();
        hero.save(out);
        ++count;
    }
    for(int i=0;i<int(species.size());i++){
        if(!selected(species[i].name))continue;
        Critter(i).save(out);
        ++count;
    }
    if(argc>2&&count!=argc-2)throw std::runtime_error("Unknown or duplicate character");
} catch(const std::exception& ex){
    std::cerr<<ex.what()<<'\n';
    return 1;
}
