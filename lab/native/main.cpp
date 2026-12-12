#include "nyxara.hpp"
#include "sentinels.hpp"
#include "music.hpp"
#include "loud.hpp"
#include "briarok.hpp"
#include "fulgra.hpp"
#include "nivor.hpp"
#include "accents.hpp"
#include "arena.hpp"
using namespace forge;
int main(int argc,char** argv)try{
    if(argc<2)throw std::runtime_error("forge <output directory> [guardian...]");
    std::filesystem::path folder=argv[1];
    std::filesystem::create_directories(folder);
    int count=0;
    for(int i=0;i<int(cast.size());i++){
        if(argc>2 && std::find(argv+2,argv+argc,string(cast[i].name))==argv+argc)continue;
        Character b(i);
        if(i==0){morthos(b);bells(b);}
        else if(i==1){vulkar(b);guitar(b);}
        else if(i==2){nyxara(b);harp(b);}
        else if(i==3){briarok(b);drums(b);}
        else if(i==4){fulgra(b);decks(b);}
        else if(i==5){nivor(b);organ(b);}
        attackAccents(b);
        b.save(folder);
        ++count;
    }
    if(argc>2 && count!=argc-2)throw std::runtime_error("Unknown or duplicate guardian");
}catch(const std::exception& ex){
    std::cerr<<ex.what()<<'\n';
    return 1;
}
