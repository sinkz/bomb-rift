#pragma once
#include "glb.hpp"

// Small monsters have rigid weights too. The game can sample one palette
// of bone transforms for the whole species and vary the pose per instance.
namespace forge {
struct Species {
    const char* name;
    Color light,eye;
};
constexpr array<Species,8> species{{
    {"slime",0xc445ff,0xffcb40}, {"ember",0xff3c0a,0xffcd31},
    {"beetle",0x7039ff,0xff96fa}, {"wisp",0x00cde5,0x9dfff3},
    {"spore",0x9cfc42,0xffbd39}, {"weaver",0xc839ec,0xff8025},
    {"oracle",0x20f5a8,0xffe173}, {"mimic",0xff2062,0xffb82e},
}};
enum class Motion{Idle,Walk,Cast,Strike,Hurt,Disguise};
struct Phase {
    double u,t,breath,walk,bounce,draw,snap,hurt,hide,blink;
    explicit Phase(Motion act,double v):u(v),t(tau*v){
        breath=act==Motion::Idle?sin(t):0;
        walk=act==Motion::Walk?sin(t):0;
        bounce=walk*walk;
        draw=act==Motion::Cast?ease(v/.79):0;
        snap=act==Motion::Strike?ease(v/.19)*(1-ease((v-.29)/.68)):0;
        hurt=act==Motion::Hurt?ease(v/.23)*(1-ease((v-.235)/.765)):0;
        hide=act==Motion::Disguise;
        blink=act==Motion::Idle?pow(sin(pi*clamp((v-.684)/.079)),2):0;
    }
};
struct Critter:Brush{
    const Species& spec;
    const Paint ink{0x150f27},eyes=hot(spec.eye),shine=enamel(0xfffcf2);
    int origin,body;
    using Frames=vector<Pose>;
    vector<std::function<void(Frames&,const Phase&)>> animate;
    explicit Critter(int index):spec(species.at(index)){
        origin=joint("Origin",-1,{});
        body=joint("Heart",origin,{0,.398,0});
        switch(index){
            case 0:jelly();break;
            case 1:charger();break;
            case 2:crawler(false);break;
            case 3:tide();break;
            case 4:fungus();break;
            case 5:crawler(true);break;
            case 6:healer();break;
            case 7:coffer();break;
        }
    }
    void bead(Paint c,V center,V r,Q q={},int n=8){
        orb(c,center,r,q,n,5);
    }
    // The socket, highlights and iris compress about the same eyelid pivot.
    void face(int parent,V center,double d,double r,double angle=.19,bool pupils=true,double slant=.1){
        const int lids=joint("Lids",parent,center);
        for(double s:sides){
            Q q=ry(s*.28)*rx(-angle)*rz(s*slant);
            V o=center+X*(s*d);
            orb(ink,o,{r*1.22,r*1.44,r*.68},q,12,7);
            orb(eyes,o+q*V{0,0,r*.403},{r*.98,r*1.17,r*.49},q,12,7);
            if(!pupils)continue;
            bead(ink,o+q*V{-.085*s*r,-.025*r,.78*r},{r*.46,r*.82,r*.249},q,10);
            bead(shine,o+q*V{-.163*r,.357*r,r},{r*.232,r*.257,r*.102},q,8);
        }
        animate.push_back([lids](Frames& p,const Phase& k){
            p[lids].s.y=1-.955*k.blink-.61*k.hurt-.31*k.draw;
        });
        bone=parent;
    }
    void jelly();
    void charger();
    void crawler(bool web);
    void tide();
    void fungus();
    void healer();
    void coffer();
    void save(const std::filesystem::path& directory)const{
        GLB file(*this);
        file.shape(spec.light,spec.eye);
        const auto clip=[&](Motion act,const char* name,double length,int rate){
            file.clip(name,length,rate,[&](Frames& p,double u){
                Phase k(act,u);
                for(const auto& motion:animate)motion(p,k);
                p[body].q=rz(.135*k.hurt)*rx(-.187*k.hurt)*p[body].q;
                p[origin].p.z-=.071*k.hurt;
            });
        };
        clip(Motion::Idle,"Idle",2.4,24);
        clip(Motion::Walk,"Walk",.64,28);
        clip(Motion::Cast,"Cast",1.,24);
        clip(Motion::Strike,"Strike",.44,32);
        clip(Motion::Hurt,"Hurt",.18,48);
        if(string(spec.name)=="mimic")clip(Motion::Disguise,"Disguise",1.6,15);
        file.write(directory/(string(spec.name)+".glb"),spec.name);
    }
};
} // namespace forge
