#pragma once
#include "spark.hpp"
namespace forge {
inline void Spark::pose(vector<Pose>& p,SparkAct act,double u) const{
    using enum SparkAct;
    const double t=tau*u, wave=sin(t), idle=act==Idle, run=act==Run;
    const double beat=sin(pi*clamp(u/.92));
    const double pulse=ease(u/.265)*(1.-ease((u-.4)/.6));
    const double wind=sin(pi*clamp(u/.26));
    const double drop=act==Fall?ease(u/.65):0;
    const double lean=act==Dash?pulse:0,save=act==Block?pulse:0;
    const double place=act==Plant?ease(u/.291)*(1.-ease((u-.416)/.584)):0;
    const double hit=act==Hit?ease(u/.18)*(1.-ease((u-.237)/.763)):0;
    const double cheer=act==Cheer?sin(pi*clamp((u-.178)/.662)):0;
    const double salute=act==Salute?ease(u/.22)*(1.-ease((u-.82)/.18)):0;
    const double stride=run*wave, squish=act==Cheer?wind:0;
    const double move=run*.11+.44*lean+.325*place-.168*hit+.074*save;
    const double hop=run*.063*pow(cos(t),2)+.196*cheer+.091*hit;
    const double spring=.1*squish+.095*place+.11*save+.05*lean;
    p[root].p.y+=hop;
    p[root].s={1+.46*spring,1.-spring+.07*cheer,1+.45*spring};
    p[root].q=rz(-1.31*drop)*ry(.091*hit-.149*place-.28*save);
    p[body].q=rx(move)*rz(.093*stride-.141*hit+.08*place+.097*salute)*
      ry(-.13*stride+.068*wave*idle+.21*salute-.12*save-.13*place);
    p[body].p=p[body].p+V{.025*stride,.011*idle*wave+.007*run*cos(2*t)-.051*drop,.083*place+.078*lean};
    // Keep the whole face readable at the fixed overhead angle.
    p[head].q=rx(-.318+.023*wave-.47*move+.052*run*cos(2*t)-.095*cheer-.068*save+.161*drop)
        *ry(.094*wave*idle+.083*stride-.171*salute+.195*place)*rz(-.05*stride+.133*hit-.184*salute);
    const double blink=pow(max(0.,cos(t-1.97)),141)*idle;
    const double wink=pow(max(0.,cos(t-.32)),18)*salute;
    p[eyes].s.y=1-.89*blink-.87*hit-.81*drop-.63*wink+.08*cheer;
    p[brows].p.y+=.02*cheer-.01*lean-.025*hit+.006*idle*wave;
    p[brows].q=rz(.166*salute+.077*hit);
    p[antenna].q=rz(.327+.179*stride+.162*salute+.063*wave)
         *rx(-.132-.62*lean-.212*run*cos(2*t)+.405*hit-.19*place+.24*cheer);
    p[scarf].q=ry(.034-.71*run-.91*lean+.11*save)
         *rz(.131-.15*run-.153*lean-.091*hit+.091*wave);
    for(const auto& [upper,fore,hand,leg,boot,tail,s]:limbs){
        const double k=stride*s, lead=s>0?1:0;
        const double h=sin(t+(s<0?pi:0));
        const double step=run*max(0.,h);
        const double wing=cheer*.88+salute*(lead?.79:.07);
        const double reach=lean*(lead?.43:.958)+.724*k-.77*place-1.2*save-.316*hit-.453*cheer;
        p[upper].p.x+=s*(.012+.016*abs(k)+.016*lean+.027*save+.013*hit+.049*wing+.022*place);
        p[upper].p.y+=.052*wing;
        p[upper].q=rx(reach-.08-.031*wave)*rz(s*(.144+.073*abs(k)+.22*lean+.346*hit+.172*drop+wing*1.23));
        p[fore].q=rx(-.17-.182*place-.194*run-.154*hit+.31*lean-.24*save-.38*wing)*ry(-s*(.163*save+.174*place));
        p[hand].q=rx(.141*run-.16*place+.16*cheer)*rz(s*(.189*hit+.164*wing+.05*sin(t*3+s)*salute));
        const double swing=-.754*k+.44*lean+.275*cheer+.154*place+.14*hit;
        p[leg].p.y+=.038*step;
        p[leg].q=rx(swing)*rz(s*(.08*lean+.17*cheer+.141*save+.139*drop));
        p[boot].q=rx(-.72*swing+.223*step)*ry(.081*s);
        p[tail].q=rz(.061*sin(t*2-s*.73)+.115*run*sin(t*2+s)+.074*hit-.104*cheer)
            *rx(-.091*sin(t+s)+.16*lean-.127*hit)*ry(.106*sin(t-s*.82)+.079*beat*(act!=Run&&act!=Idle));
    }
}

inline void Spark::save(const std::filesystem::path& out) const{
    using enum SparkAct;
    GLB file{*this};
    file.shape(0xff6222,0xffe595);
    auto take=[&](string label,SparkAct act,double length,int hz=40){
        file.clip(label,length,hz,[&](auto& p,double u){
            pose(p,act,u);
            // The widest sole and helmet badge count for floor contact,
            // even though the game chooses its outfit after loading the GLB.
            for(size_t j=0;j<p.size();j++) if(rig.joints[j].hidden)p[j].s=one;
            file.floorContact(p);
            for(size_t j=0;j<p.size();j++) if(rig.joints[j].hidden)p[j].s={};
        });
    };
    take("Idle",Idle,3.26,30);
    take("Run",Run,.384,65);
    take("Plant",Plant,.34,64);
    take("Dash",Dash,.32,64);
    take("Block",Block,.36,64);
    take("Hurt",Hit,.42,55);
    take("Cheer",Cheer,.65,52);
    take("Death",Fall,.84);
    take("Salute",Salute,1.46);
    file.write(out/"spark.glb","spark");
}
}
