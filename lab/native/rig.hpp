#pragma once
#include "glb.hpp"
namespace forge {
struct Profile {
    const char *name;
    Color pulse,edge;
    int bpm;
    V neck;
    V shoulder;
    Paint base,trim;
};
const array<Profile,6> cast{{
    {"morthos",0xd765ff,0xffed91,120,{0,2.48,.01},{1.05,2.24,0},0x67518f,metal(0xe8b359)},
    {"vulkar",0xff4816,0xffe272,150,{0,2.63,.04},{1.04,2.31,-.04},metal(0x3a2935),metal(0xf58932)},
    {"nyxara",0x55fff6,0xffdf9c,132,{0,2.47,.02},{.565,2.194,.015},fabric(0x14667a),metal(0xfcd87f)},
    {"briarok",0xff5274,0xdbfc63,144,{0,1.77,.56},{1.21,1.59,.19},0x62322b,0x91be38},
    {"fulgra",0x38dcff,0xffbe28,160,{0,1.46,.645},{.962,1.53,.512},metal(0x304865),metal(0xde873a)},
    {"nivor",0x41efff,0x9b99ff,128,{0,1.91,.677},{1.226,1.57,.36},0x6193bb,enamel(0xdbfcff)},
}};
struct Leg {
    int upper,lower,foot;
    V a,b,c;
    double phase;
};
struct Limb {
    int upper,lower,wrist;
    double side;
};
struct Link {
    int shoulder,elbow,hand;
    V pole;
    double reach;
};
enum class Mode{Idle,Walk,Entrance,Attack,Hurt,Stagger,Death,Solo};
struct Beat {
    double phase,beat,pulse,attack;
    explicit Beat(double u):phase(u),beat(u*16),pulse(pow(max(0.,1-std::fmod(beat,1.)),3)),attack(pow(max(0.,cos(phase*tau*16)),4)){}
};
struct Motion {
    Mode mode;
    double u,t,wave,push,kick,hit,stun,fall,walk,spawn;
    explicit Motion(Mode m,double time):mode(m),u(time),t(tau*u),wave(sin(t)),
        push(m==Mode::Attack?ease(u/.36)*(1-ease((u-.38)/.17)):0),
        kick(m==Mode::Attack?ease((u-.395)/.156)*(1-ease((u-.58)/.403)):0),
        hit(m==Mode::Hurt?ease(u/.13)*(1-ease((u-.165)/.733)):0),
        stun(m==Mode::Stagger?1.:0.),
        fall(m==Mode::Death?ease((u-.09)/.74):0),
        walk(m==Mode::Walk?1.:0.),
        spawn(m==Mode::Entrance?sin(pi*clamp((u-.354)/.4)):0){}
};
V elbow(V a,V b,V pole,double reach){
    const V axis=(b-a).unit(),bend=pole.reject(axis).unit();
    const double height=sqrt(max(.0025,reach*reach-(b-a).dot(b-a)*.25));
    return (a+b)*.5+bend*height;
}
struct Character:Brush{
    const int id;
    const Profile spec;
    int base,torso,head,stage;
    vector<Leg> legs;
    vector<Limb> arms;
    vector<int> replace;
    array<Link,2> links{};
    vector<std::function<void(vector<Pose>&,const Motion&)>> accents;
    std::function<void(vector<Pose>&,const Beat&)> concert;
    explicit Character(int type):id(type),spec(cast.at(type)){
        base=joint("Origin",-1,{});
        torso=joint("Torso",base,{0,1.3,0});
        head=joint("Head",torso,spec.neck);
        stage=joint("Recital",torso,{},true);
        bone=torso;
    }
    void floatTrim(string name,int parent,V origin,double side,double phase,V extent){
        int k=joint(name,parent,origin);
        accents.push_back([=](auto& p,const Motion& m){
            const double a=sin(m.t+phase)*.66+sin(2*m.t+phase)*.34+m.kick*1.8-m.push*.72+m.hit;
            p[k].q=rx(a*extent.x)*ry(side*a*extent.y)*rz(side*a*extent.z);
        });
    }
    void hinge(string name,int parent,V origin,V axis,double excursion,double offset=0.){
        int k=joint(name,parent,origin);
        accents.push_back([=](auto& p,const Motion& m){
            p[k].q=turn(axis,excursion*(.22*sin(2*m.t+offset)+1.37*m.kick-.68*m.push+.4*m.hit+.84*m.fall));
        });
    }
    Limb arm(double s,V elbowPt,V wristPt){
        const auto tag=suffix(s);
        V a=spec.shoulder;a.x*=s;
        Limb l{joint("Arm"+tag,torso,a),0,0,s};
        l.lower=joint("Forearm"+tag,l.upper,elbowPt);
        l.wrist=joint("Hand"+tag,l.lower,wristPt);
        replace.push_back(l.upper);arms.push_back(l);return l;
    }
    Leg leg(double s,int idx,V hip,V knee,V ankle){
        const string tag=suffix(s)+std::to_string(idx);
        int a=joint("Hip"+tag,base,hip),b=joint("Knee"+tag,a,knee),c=joint("Foot"+tag,b,ankle);
        Leg l{a,b,c,hip,knee,ankle,(s<0?0.:pi)+pi*idx};
        if(id>=3&&idx==0)replace.push_back(a);
        legs.push_back(l);return l;
    }
    // Two rotating segments keep the paw planted during the stance and
    // follow a short easing arc during the swing. The foot counters the knee.
    void step(vector<Pose>& p,const Leg& leg,const Motion& m)const{
        auto [up,down,foot,a,b,c,phase]=leg;
        const double t=m.t+phase;
        double stride=(id==4?.287:.24)*m.walk;
        V lift=Y*(.18*m.walk*pow(max(0.,sin(t)),1.5));
        V target=c+lift-Z*(stride*cos(t));
        V anchor=a+Y*(.042*m.walk*cos(t*2)-.072*m.push-.06*m.kick-.198*m.fall);
        const V pole=(b-a).reject((c-a).unit()).unit();
        const double l=(a-b).len(),r=(b-c).len();
        const V dir=(target-anchor).unit();
        const double d=std::clamp((target-anchor).len(),abs(l-r)+.002,l+r-.001);
        const double h=(d*d+l*l-r*r)/(2*d);
        const V knee=anchor+dir*h+pole.reject(dir).unit()*sqrt(max(0.,l*l-h*h));
        Q first=aim(b-a,knee-anchor),second=aim(c-b,target-knee);
        p[up].p=anchor;p[up].q=first;
        p[down].q=first.inv()*second;
        p[foot].q=second.inv()*rx(-lift.y*sin(t*2)*.82);
    }
    void pose(vector<Pose>& p,Mode mode,double u)const{
        Motion m(mode,u);
        bool solo=mode==Mode::Solo;
        double t=m.t,breath=sin(t)*(id==2?.046:.031);
        double sway=m.walk*sin(t),raise=m.push,impact=m.kick;
        if(mode==Mode::Entrance){
            p[base].p.y=(1-ease(u/.39))*(id==2?1.8:2.42);
            p[base].q=ry((id==2?tau:1.14)*(1-ease(u/.51)));
            double squash=sin(pi*clamp((u-.36)/.24));
            p[base].s={1+.087*squash,1-.148*squash,1+.087*squash};
        }
        if(mode==Mode::Death){
            double k=ease((u-.61)/.38);
            p[base].q=ry(.2*m.fall);
            p[base].s=one*(1-k*.94);
            p[base].p.y=.16*sin(m.fall*pi)-.018*k;
        }
        if(id==2)p[base].p.y+=(.184+.016*sin(m.t))*(1-.92*m.fall);
        Beat song(u);
        if(solo){
            t*=8;breath=.024*sin(t);
            p[stage].s=one;
            for(int a:replace)p[a].s={};
            concert(p,song);
        }
        const double dip=.104*impact+.045*raise+.065*m.spawn+.134*m.stun+.305*m.fall;
        const double jump=(id==2?.31:id==4?.156:.112)*raise+.058*m.walk*cos(2*t);
        p[torso].p=p[torso].p+V{.078*sway+.074*m.stun*sin(2*t),breath-dip+jump,.12*impact-.094*m.hit};
        double arc=solo?.036*cos(t*2):.022*cos(t);
        double tilt=arc-.162*raise+.169*impact-.13*m.hit+.13*m.stun+.45*m.fall-.11*m.spawn;
        double yaw=solo?.09*sin(t*.5):.048*sin(t)+.086*sway+.135*m.hit;
        if(id==0)yaw+=.204*(raise-impact);
        if(id==2)yaw+=.327*raise-.45*impact;
        p[torso].q=ry(yaw)*rx(tilt)*rz(.031*sin(t)+.06*sway+.106*m.hit);
        p[head].q=ry(-.72*yaw+.102*sin(t))*
            rx(.046*sin(t*2)-.123*raise-.164*m.hit+.26*m.stun+.23*m.fall+(solo?.11*cos(t*4):0))*
            rz(.046*cos(t)+.156*m.hit+.062*m.stun*sin(2*t));
        for(auto& l:legs)step(p,l,m);
        for(auto [a,b,c,s]:arms){
            double swing=.365*s*sway-.043*sin(t+s);
            double prep=id==0?(s<0?.47:1.42):id==1?.89:.48;
            double sweep=raise*prep+(id==2?.78:.28)*impact;
            p[a].q=rz(s*(.052+.052*cos(t)+raise*(id==2?1.12:.48)+.252*m.spawn+.14*m.hit))*
                rx(swing-sweep-.52*m.spawn-.31*m.hit+.1*m.stun);
            p[b].q=rx(-.107-.062*cos(t)-.376*raise-.23*impact-.215*m.spawn);
            p[c].q=ry(s*.08*sin(2*t))*rx(.072*cos(t)+.18*raise);
            if(id==2 && s<0){
                // Lead with the crystal, keeping the staff outside the antlers.
                p[a].q=rz(-.132-.43*raise-.227*m.spawn)*rx(swing-.292*raise-.577*impact-.298*m.spawn);
                p[c].q=(p[a].q*p[b].q).inv()*rz(.11+.19*raise+.062*m.spawn)*rx(.73*impact+.035*sin(t));
            }
        }
        for(const auto& f:accents)f(p,m);
    }
    void save(const std::filesystem::path& folder)const{
        GLB glb{*this};
        glb.shape(spec.pulse,spec.edge);
        auto animate=[&](string name,Mode mode,double time,int rate=24){
            glb.clip(name,time,rate,[&](auto& p,double u){pose(p,mode,u);});
        };
        animate("Idle",Mode::Idle,2.8,18);
        animate("Walk",Mode::Walk,1.2,30);
        animate("Entrance",Mode::Entrance,1.68,36);
        animate("Attack",Mode::Attack,1.9,36);
        animate("Hurt",Mode::Hurt,.82,30);
        animate("Stagger",Mode::Stagger,2.4);
        animate("Death",Mode::Death,1.8,30);
        animate("Solo",Mode::Solo,960./spec.bpm,48);
        glb.write(folder/(string(spec.name)+".glb"),spec.name);
    }
};
} // namespace forge
