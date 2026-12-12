#pragma once
#include "glb.hpp"

// Wardens of the first arena in each world. The same contact key anchors
// both the jump and the first wave of their two-part attack. World-space
// flight and the choice of landing cell belong to the simulation.
namespace forge {
struct Alloy {
    const char *name;
    Color shadow,body,light,trim,glow,eyes;
    double breadth,depth;
};
constexpr array<Alloy,6> alloys{{
    {"bronzo",0x321960,0x734caa,0xaf8de8,0xf5ac41,0xe29aff,0xffe394,.83,.48},
    {"fusel",0x230f20,0x593342,0xb14528,0xff8725,0xff550e,0xffdc5c,.91,.55},
    {"nacar",0x121a41,0x174778,0x1cacae,0xf4c276,0x33fdeb,0xb5fffe,.756,.435},
    {"urze",0x37212a,0x89472d,0x9bcc3a,0xef9d47,0xff2973,0xdeff71,.88,.528},
    {"voltis",0x142044,0x284a76,0xe88826,0xffd049,0x47ebff,0xbaffff,.852,.50},
    {"serac",0x122a59,0x2e68a7,0x78c9fa,0xe8f7ff,0x77f4ff,0xbaffff,.88,.518},
}};

enum class Act { Idle,Walk,Entry,Swing,Leap,Echo,Hurt,Stagger,Fall };
struct Cue {
    Act act;
    double u,t,walk,raise,hang,slam,hit,stun,fall,burst,arrive;
    explicit Cue(Act a,double v):act(a),u(v),t(tau*v){
        const bool cast=a==Act::Swing||a==Act::Leap||a==Act::Echo;
        walk=a==Act::Walk;
        raise=cast?ease(v/.337)*(1.-ease((v-.391)/.149)):0;
        hang=a==Act::Leap?sin(pi*clamp((v-.28)/.27)):0;
        slam=cast?ease((v-.41)/.14)*(1-ease((v-.604)/.388)):0;
        hit=a==Act::Hurt?ease(v/.136)*(1-ease((v-.16)/.72)):0;
        stun=a==Act::Stagger;
        fall=a==Act::Fall?ease(v/.755):0;
        burst=a==Act::Echo?sin(pi*clamp((v-.61)/.33)):0;
        arrive=a==Act::Entry?sin(pi*clamp((v-.356)/.36)):0;
    }
};
struct Warden:Brush {
    const int id;
    const Alloy spec;
    Paint dark,base,plate,edge,glow,eyes;
    int origin,torso,head,lids,heart;
    struct Link {int shoulder,forearm,fist,thigh,ankle;double side;};
    vector<Link> limbs;
    vector<std::function<void(vector<Pose>&,const Cue&)>> details;
    explicit Warden(int type):id(type),spec(alloys.at(id)),dark(spec.shadow),
        base(id==2?fabric(spec.body):Paint(spec.body)),plate(enamel(spec.light)),
        edge(metal(spec.trim)),glow(lit(spec.glow)),eyes(hot(spec.eyes)){
        origin=joint("Origin",-1,{});
        torso=joint("Torso",origin,{0,1.065,0});
        head=joint("Head",torso,{0,1.612,.013});
        heart=joint("Heart",torso,{0,1.035,spec.depth+.078});
        lids=joint("Eyes",head,{0,1.857,.544});
        for(double s:{-1.,1.}){
            const auto tag=suffix(s);
            const double arm=spec.breadth;
            int upper=joint("Shoulder"+tag,torso,{s*arm,1.38,-.012});
            int lower=joint("Elbow"+tag,upper,{s*(arm+.125),.968,.042});
            int wrist=joint("Fist"+tag,lower,{s*(arm+.15),.695,.228});
            int thigh=joint("Hip"+tag,origin,{s*.33,.71,-.037});
            int boot=joint("Ankle"+tag,thigh,{s*.369,.293,.044});
            limbs.push_back({upper,lower,wrist,thigh,boot,s});
        }
    }
    void pose(vector<Pose>& p,Act act,double u) const {
        Cue m(act,u);
        const double t=m.t,w=sin(t)*m.walk,b=sin(t+.71*id);
        const double curl=m.raise, dive=m.slam, fall=m.fall, stun=m.stun;
        const double land=sin(pi*clamp((u-.491)/.164))*dive+.88*m.arrive;
        const double load=.132*curl+.104*land+.075*stun;
        double pitch=-.201*curl+.294*dive+.198*stun-.15*m.hit+.061*m.walk;
        double yaw=.072*b+.141*w+.23*m.hit+.11*stun*sin(3*t);
        double roll=.043*b+.086*w+.125*m.hit+.083*stun*cos(t*2);
        double drive=.185*dive-.105*m.hit;
        switch(id){
        case 0: yaw+=.22*curl-.1*dive; pitch-=.167*curl; break;
        case 1: yaw+=.612*curl-.54*dive+.53*m.burst;drive+=.208*dive;break;
        case 2: roll+=.24*curl-.27*dive; yaw-=.4*curl-.49*dive;break;
        case 3: pitch+=.114*curl+.097*dive; yaw+=.292*m.burst;break;
        case 4: pitch-=.173*curl; yaw-=.52*curl-.36*dive; break;
        case 5: roll-=.162*curl-.195*dive; pitch+=.17*dive-.187*curl;break;
        }
        const double collapse=ease((u-.416)/.491)*(act==Act::Fall);
        const double floating=id==2?.162+.085*sin(t):0.;
        p[origin].p.y=floating*(1-.98*fall);
        if(act==Act::Entry){
            p[origin].p.y+=2.12*(1-ease(u/.408));
            p[origin].q=ry((id==2||id==4?-tau:.797)*(1-ease(u/.475)));
        }
        if(act==Act::Fall){
            p[origin].q=ry(.52*fall)*rx(-.635*fall);
            p[origin].p.y+=.197*sin(pi*fall);
        }
        p[origin].s=V{1+.105*land,1-.149*land,1+.126*land}*(1-.995*collapse);
        p[torso].p=p[torso].p+V{.059*w+.09*stun*sin(2*t),.038*b+.058*m.walk*cos(2*t)
            -load+.093*m.hang+.066*m.burst-.32*fall,drive};
        p[torso].q=ry(yaw)*rx(pitch+.21*fall)*rz(roll);
        p[head].q=ry(-.714*yaw-.083*sin(t+.5))*rx(-.147+.062*sin(2*t)-.196*curl
            -.109*m.hit+.228*stun+.183*fall)*rz(-.48*roll+.094*m.arrive);
        const double blink=1-.91*pow(max(0.,cos(t+.62)),140.);
        p[lids].s.y=(act==Act::Idle?blink:1.)*(1.-.58*stun-.73*m.hit)*(1+.318*curl-.31*dive);
        p[heart].s=one*(1+.038*sin(2*t)+.191*curl+.14*m.burst);
        for(const auto& [upper,lower,wrist,hip,foot,s]:limbs){
            const double stride=s*w, lead=s>0?1.:0.;
            double sweep=curl*.67+dive*.42, fan=.26+.042*b+.285*curl+.22*stun;
            double flex=.184+.085*cos(t+s)+.12*dive+.264*curl;
            switch(id){
            case 0: sweep+=.527*curl-.134*dive;fan+=.36*curl;break;
            case 1: sweep+=.742*(lead*dive+(1-lead)*curl)+.804*m.burst*(1-lead);break;
            case 2: fan+=.486*curl+.379*dive;flex+=.09;break;
            case 3: fan+=.18*curl; sweep+=.44*curl-.33*dive+.413*m.burst;break;
            case 4: fan+=.404*curl; sweep+=.44*curl+.611*dive;break;
            case 5: sweep+=.717*curl-.193*dive;fan+=.33*curl;break;
            }
            const double swing=.316*stride-.053*sin(t+s);
            // Open the shoulder before lifting it, so the gauntlets
            // stay outside the visor through the entire wind-up.
            p[upper].p.x+=s*(.046+.049*curl+.065*stun);
            p[upper].q=rx(swing-sweep-.41*m.arrive-.4*m.hit+.131*stun-.27*m.hang)*
                rz(s*(fan+.19*m.arrive+.23*m.hang+.24*m.hit+.51*fall));
            p[lower].q=rx(-flex+.195*stun);
            p[wrist].q=ry(s*.088*cos(2*t))*rx(.133*curl-.102*m.arrive);
            const double bounce=pow(max(0.,sin(t+(s<0?pi:0))),1.4)*m.walk;
            const double footSwing=-.541*stride+.274*m.hang*s-.118*fall;
            p[hip].q=rx(footSwing)*rz(s*(.057*m.walk+.121*curl+.271*m.hang));
            p[hip].p.y+=.099*bounce-.078*curl-.127*land-.14*fall;
            p[foot].q=rx(-footSwing+.16*bounce+.36*m.hang);
        }
        for(auto& detail:details)detail(p,m);
    }
    void save(const std::filesystem::path& folder) const {
        GLB file{*this};
        file.shape(spec.glow,spec.eyes);
        auto add=[&](string clip,Act mode,double time,int fps){
            file.clip(clip,time,fps,[&](auto& p,double u){pose(p,mode,u);},mode==Act::Leap||mode==Act::Echo?20:1);
        };
        add("Idle",Act::Idle,2.8,24);
        add("Walk",Act::Walk,1.04,30);
        add("Entrance",Act::Entry,1.53,36);
        add("Attack",Act::Swing,1.6,50);
        add("Leap",Act::Leap,1.6,50);
        add("Echo",Act::Echo,1.6,50);
        add("Hurt",Act::Hurt,.52,30);
        add("Stagger",Act::Stagger,2.,30);
        add("Death",Act::Fall,1.08,45);
        file.write(folder/(string(spec.name)+".glb"),spec.name);
    }
    void body();
    void plateShield(double side,double width,double depth);
    void helm();
    void fists();
    void regalia();
};
}
