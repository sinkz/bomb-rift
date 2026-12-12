#pragma once
#include "rig.hpp"

namespace forge {
// These flourishes travel with the GLB. Timing is in units of the Attack
// clip. A collapsed joint hides the whole accent in every other take.
inline void attackAccents(Character& b){
    const auto pulse=lit(b.spec.pulse),shine=hot(b.spec.edge);
    int sequence=0;
    auto effect=[&](int parent,V at,double start,double end,auto motion){
        int joint=b.joint("Accent"+std::to_string(sequence++),parent,at,true);
        b.accents.push_back([=](auto& p,const Motion& m){
            if(m.mode!=Mode::Attack || m.u<=start || m.u>=end)return;
            const double u=(m.u-start)/(end-start);
            const double amplitude=ease(u/.285)*(1-ease((u-.664)/.336));
            p[joint].s=one*amplitude;
            motion(p[joint],u,amplitude);
        });
    };
    if(b.id==0){
        // Two ripples with small, widely spaced tuning marks.
        for(int j=0;j<2;j++){
            V o{0,.098+.023*j,0};
            effect(b.base,o,.492+.051*j,.831+.08*j,[=](Pose& pose,double u,double a){
                double r=(1.048+1.18*ease(u))*(1-.98*ease((u-.887)/.113));
                pose.s={r,a,r};
                pose.q=ry((j?1:-1)*.55*u);
            });
            b.ring(j?pulse:shine,o,1,.011,frontQ,1,52,5);
            for(int i=0;i<16;i++){
                Q q=ry(i*tau/16);
                b.jewel(j?shine:pulse,o+q*Z*.996,{.043,.076,.056},q);
            }
        }
    }else if(b.id==1){
        // Furnace vents flare from the back plate and lean with the hook.
        for(double s:sides)for(int j=0;j<3;j++){
            V o{s*(.693+.027*j),1.341+.143*j,-.286};
            effect(b.torso,o,.136+.054*j,.852-.036*j,[=](Pose& p,double u,double a){
                p.q=rz(-s*(.084+.18*sin(tau*u+j)))*rx(-.192+.14*cos(2*tau*u));
                p.s={a,a*(1+.155*sin(3*tau*u+s+j)),a};
            });
            V path{s*(1.395+.179*j),1.667-.275*j,-.382};
            b.sweep(pulse,{{o,.038},{o+path*.41,.257,.119},{o+path*.734+X*(s*.11),.116,.065},
                {o+path,.001}},7,X,false);
            b.sweep(shine,{{o+Z*.046,.017},{o+path*.421+Z*.114,.127,.049},
                {o+path*.78+Z*.086,.001}},6,X,false);
        }
    }else if(b.id==2){
        const int wrist=b.arms.front().wrist;
        V o=b.rig.joints[wrist].pivot+V{-.021,1.294,.528};
        effect(wrist,o,.113,.792,[](Pose& p,double u,double a){
            p.q=rz(tau*ease(u))*ry(.121*sin(tau*u));
            p.s={a,a,a};
        });
        b.ring(pulse,o,.472,.022,{},1,24,6);
        for(int j=0;j<8;j++){
            Q q=rz(j*tau/8);
            b.jewel(j%2?pulse:shine,o+q*Y*.478,{.056,j%2?.105:.178,.064},q);
        }
    }else if(b.id==3){
        for(int j=0;j<12;j++){
            double angle=j*tau/12;V ray=rz(angle)*Y;
            V o=V{0,1.656,1.067}+ray*.834+Z*.302;
            effect(b.head,o,.394+.027*(j%4),.804+.023*(j%3),[=](Pose& p,double u,double){
                p.p=p.p+ray*((.883+.149*(j%3))*ease(u/.813))+Y*(.622*u)+Z*(u*.55);
                p.q=rz(.57*u)*ry(tau*u);
            });
            b.jewel(j%2?shine:pulse,o,{.077,.201,.058},rz(angle));
            b.ball(shine,o+ray*.14,.046,7);
        }
    }else if(b.id==4){
        for(double s:sides){
            V o{s*.833,3.277,-.683};
            effect(b.torso,o,.187,.786,[=](Pose& p,double u,double a){
                p.q=rx(.174*sin(tau*u*3))*rz(s*.159*sin(6*tau*u));
                p.s={a,a*(.944+.105*cos(6*tau*u)),a};
            });
            vector<V> path{o,o+V{s*.414,-.44,.27},o+V{s*.582,-.186,.492},
                o+V{s*.947,-.879,.734},o+V{s*1.088,-.623,.92},o+V{s*1.473,-1.21,1.072}};
            b.wire(pulse,path,.035,7);
            for(auto pt:path)b.ball(pulse,pt,.057,8);
            b.jewel(shine,path.back(),{.071,.191,.071},rz(.648*s));
        }
    }else if(b.id==5){
        for(double s:sides)for(int j=0;j<3;j++){
            V o{s*(1.551-.338*j),.021,1.437+.384*j};
            const double h=1.079-.189*j;
            effect(b.base,o,.455+.039*j,.839+.034*j,[=](Pose& p,double u,double a){
                p.s={a,a*(.82+.247*ease(u/.123)),a};
            });
            b.sweep(enamel(0x669afa),{{o,.16},{o+Y*(h*.356),.228},
                {o+V{.09*s,h*.74,0},.145},{o+V{s*.221,h,.061},.001}},6,X,false);
            b.jewel(pulse,o+V{s*.055,.426*h,.195},{.089,.231*h,.081},rz(-.105*s));
        }
    }
}
}
