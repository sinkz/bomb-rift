#pragma once
#include "rig.hpp"
namespace forge {
// Grip space is upstream of the hand and wrist, including for glissandi.
// Shoulder -> elbow -> wrist is solved from the contact, never the camera.
inline int hands(Character& b,int parent,double side,V pole,double length){
    int index=int(side>0);
    string tag=suffix(side);
    V a=b.spec.shoulder;a.x*=side;pole.x*=side;
    const auto& [name,light,accent,neck,shoulder,base,trim]=b.spec;
    const double r=array{.243,.242,.134,.217,.11,.243}[b.id];
    b.bone=b.stage;
    b.orb(base,a,{r*1.54,r*1.33,r*1.47},rz(-side*.12),14,8,.82);
    b.orb(trim,a+Y*r*.38,{r*1.54,r*.41,r*1.52},rz(-side*.11),14,5);
    b.jewel(lit(light),a+V{side*r*.31,r*.38,r*1.4},{r*.47,r*.68,r*.28});
    int up=b.joint("PlayingArm"+tag,b.stage,{});
    b.loft(base,{},{{0,r*.74},{.167,r},{.72,r*.88},{.9,r*.77},{1,r*.69}},12,.8);
    b.barrel(trim,{0,.48,0},{0,.564,0},r*.975,r*.94);
    b.rod(base.tint(.48),{0,.615,0},{0,.73,0},r*.92);
    b.orb(base.tint(.6),Y,{r*1.09,r*1.18,r*1.09});
    int low=b.joint("PlayingForearm"+tag,b.stage,{});
    b.loft(base,{},{{0,r*.748},{.142,r},{.23,r*1.17},{.69,r*1.224},{.823,r*1.09},{1,r*.61}},14,.82);
    for(double y:{.19,.766})
        b.barrel(trim,Y*(y-.045),Y*(y+.042),r*1.232);
    b.barrel(base.tint(.48),Y*.86,Y*.997,r*.987,r*.791);
    for(int j=0;j<5;j++){
        Q orient=ry(j*tau/5);
        b.jewel(trim,Y*.49+orient*Z*(r*1.16),{r*.33,.218,r*.24},orient);
        b.jewel(lit(light),Y*.49+orient*Z*(r*1.35),{r*.154,.127,r*.182},orient);
    }
    b.orb(base,Y,{r*.89,r*.96,r*.89});
    int hand=b.joint("Grip"+tag,parent,{});
    b.links[index]={up,low,hand,pole,length};return hand;
}
inline void moveArm(const Character& b,vector<Pose>& p,double s,Frame instrument,
                    Frame palm,V socket,std::optional<V> elbowGuide={}){
    auto [up,lo,hand,pole,reach]=b.links[int(s>0)];
    p[hand]={palm.p,palm.q};
    V a=b.spec.shoulder;a.x*=s;
    V w=(instrument*palm).at(socket);
    V bend=elbowGuide.value_or(elbow(a,w,pole,reach));
    auto section=[&](int joint,V from,V to){
        p[joint]={from,aim(Y,to-from),{1,(to-from).len(),1}};
    };
    section(up,a,bend);section(lo,bend,w);
}
inline void pluckingHand(Character& b,double s){
    Paint skin=enamel(0xeafde2);
    b.orb(0x11516a,{s*.224,-.054,-.247},{.132,.138,.103},rz(s*.136),12);
    b.orb(skin,{s*.148,-.017,-.166},{.122,.13,.083},ry(s*.47),14);
    for(int j=-1;j<3;j++){
        V a{s*.125,j*.052,-.154};
        V m{s*(.036+.013*j*j),j*.061+.015,-.131};
        V end{s*(.018*j*j),j*.076,-.047-.023*abs(j)};
        b.sweep(skin,{{a,.033},{m,.034},{end,.027}},9);
        b.ball(skin,end,.0318);
        if(j==1)b.ball(gold,m,.037);
    }
    b.sweep(skin,{{{s*.21,.038,-.171},.048},{{s*.151,.112,-.132},.04},{{s*.137,.114,-.074},.031}});
    b.jewel(gold,{s*.174,-.006,-.085},{.084,.101,.037});
    b.jewel(lit(0x30fffa),{s*.174,-.006,-.054},{.046,.072,.023});
}
inline void harp(Character& b){
    const Paint wood=enamel(0x125064),sea=lit(0x45ffe1),cord=enamel(0xc2f7ff);
    const int frame=b.joint("Lyre",b.stage,{});
    vector<V> top,bottom;
    // Both sets of pegs are generated on the same curves as the rails.
    for(int j=0;j<=16;j++){
        double t=j/16.,x=(j-8)*.127;
        top.push_back({x,.325+.873*t+.116*sin(t*tau-.68),0});
        bottom.push_back({x,-.358-.44*sin(t*pi*.83)-.176*t,0});
    }
    b.sweep(wood,{{top.front(),.109},{{-1.165,.071,0},.167},
        {{-1.118,-.233,0},.136},{bottom.front(),.104}},12);
    b.sweep(gold,{{bottom.back(),.095},{{.964,-.26,0},.069},
        {{1.054,.48,0},.084},{top.back(),.142}},12);
    for(auto& path:{top,bottom}){
        b.wire(wood,path,.098,12);
        for(double side:sides){
            vector<V> trim;for(auto p:path)trim.push_back(p+Z*(side*.076));
            b.wire(gold,trim,.052,10);
            for(int j=0;j<=16;j+=2)b.jewel(j%4?sea:rim,path[j]+Z*(side*.126),{.046,.061,.04},ry(side<0?pi:0));
        }
    }
    for(int j=1;j<16;j++){
        b.rod((j==6||j==10)?sea:cord,bottom[j],top[j],.012,-1,7);
        for(auto p:{top[j],bottom[j]})b.barrel(bronze,p-Z*.137,p+Z*.137,.031,-1,8);
    }
    for(auto p:{V{-1.155,-.011,0},bottom.back(),top.back()}){
        b.barrel(wood,p-Z*.145,p+Z*.145,.208);
        for(double s:sides){
            b.ring(gold,p+Z*(s*.139),.181,.033);
            b.jewel(sea,p+Z*(s*.154),{.136,.157,.07},ry(s<0?pi:0));
        }
    }
    for(double s:sides){
        b.wire(gold,{top[3]+Z*(s*.044),{-1.17,.446,s*.047},{-1.17,.012,0}},.031);
        b.sweep(gold,{{top.back(),.112,.049},{{1.013+s*.143,1.345,0},.094,.053},
            {{1.04+s*.304,1.672,0},0,.009}},9);
        b.wire(gold,{bottom[10],{.614,-.851,-.018*s},{1.136,-.819,.08*s},{1.155,-.591,0}},.032);
        b.wire(wood,{{1.026,-.615,0},{1.16,.027,0},{1.168,.609,0},top.back()},.031);
    }
    for(int j=0;j<4;j++)b.jewel(sea,{1.047,.131+.196*j,.075},{.056,.104,.038});
    b.jewel(sea,{1.024,1.544,0},{.115,.273,.119});
    array<int,2> overtones{};
    for(double s:sides){
        overtones[int(s>0)]=b.joint("Harmonic"+suffix(s),frame,{});
        b.jewel(hot(0xfaf8ac),{},{.058,.106,.023});
        b.jewel(sea,{},{.109,.031,.021});
        hands(b,frame,s,{1,-.43,-.36},.773);
        pluckingHand(b,s);
    }
    b.concert=[&b,frame,overtones,top,bottom](vector<Pose>& p,const Beat& beat){
        const double t=beat.phase*tau;
        Frame lyre{{0,1.273+.037*sin(t*4),1.398},rz(-.049+.04*sin(t*4))*ry(.07*cos(t*2))};
        p[frame]={lyre.p,lyre.q};
        for(double s:sides){
            double f=t*(s>0?4:6)+(s>0?0:pi/2);
            double y=(s<0?.094:.248)+.205*sin(f)+.046*sin(t*16+s);
            Q twist=rx(.04+.146*(.5+.5*beat.stroke*s));
            V pivot{0,0,-.047};
            Frame palm{V{s*.254,y,0}+pivot-twist*pivot,twist};
            moveArm(b,p,s,lyre,palm,{s*.247,-.048,-.269});
            const double u=(beat.note%2+beat.progress)*.5;
            const auto peg=s<0?bottom[6]:top[10];
            Pose& mark=p[overtones[int(s>0)]];
            mark.p={s*.254,y+(peg.y-s*.187-y)*ease(u),.047};
            mark.s=one*(.042+.92*sin(pi*u));
        }
    };
}
}
