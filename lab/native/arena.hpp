#pragma once
#include "rig.hpp"
namespace forge {
// The instrument, fingers and elbows share the concert rig. Transfer force
// from the feet through the body so neither hand releases during a sweep.
// The one-second key is the impact. Gameplay can stretch the lead-in
// independently of the six-tenths of a second of recoil.
inline void Character::arenaClips(GLB& glb)const{
    glb.clip("Strike",1.6,60,[&](auto& p,double u){
        // Arrive exactly on the downbeat of the second bar, through the last
        // five sixteenths of the first. Always resolve the left/right grip.
        pose(p,Mode::Solo,(11.+8.*u)/64.);
        const double coil=ease(u/.434)*(1.-ease((u-.465)/.143));
        const double hit=ease((u-.48)/.145)*(1-ease((u-.667)/.326));
        const double follow=sin(pi*clamp((u-.625)/.361));
        const double brace=sin(pi*clamp((u-.584)/.152));
        const double floatUp=sin(pi*clamp((u-.236)/.376));
        double pitch=0,yaw=0,roll=0,raise=0,thrust=0,squash=0;
        switch(id){
        case 0: // Both clappers fall with the full weight of the tower.
            pitch=-.37*coil+.28*hit; yaw=.18*coil-.17*follow;
            raise=.7*floatUp; thrust=.47*hit; squash=.154*brace;
            break;
        case 1: // The neck passes through the target before the body follows.
            yaw=-1.08*coil+.63*hit+.38*follow; pitch=-.14*coil+.24*hit;
            roll=.18*coil-.16*hit; thrust=.74*hit; squash=.078*brace;
            break;
        case 2: // A gliding backhand with the curved end of the lyre.
            yaw=.99*coil-.31*hit-.73*follow; roll=.23*coil-.31*hit;
            raise=.42*floatUp+.21*follow; thrust=.96*hit; pitch=.16*hit;
            break;
        case 3: // Two shoulders wind up in sequence, then the resonators ram.
            yaw=.32*sin(tau*clamp(u/.61))*coil; roll=-.13*coil+.14*follow;
            pitch=-.235*coil+.214*hit; thrust=.57*hit; squash=.164*brace;
            break;
        case 4: // A complete scratch spin lands on the downbeat.
            yaw=-.48*coil+tau*ease((u-.366)/.268)+.31*follow;
            raise=.45*floatUp; pitch=.17*hit; thrust=.51*hit; squash=.117*brace;
            break;
        case 5: // Tip up the organ, then drive both banks into the ground.
            pitch=-.44*coil+.25*hit-.052*follow; yaw=-.064*coil;
            raise=.25*floatUp; thrust=.52*hit; squash=.181*brace;
            break;
        }
        auto& o=p[base];
        o.p=o.p+V{0,raise,thrust-.177*coil};
        o.q=ry(yaw)*rx(pitch)*rz(roll);
        o.s={1+.41*squash,1.-squash,1+.24*squash};
    },8);
    // Escape is a timed exit, distinct from the Death clip. Turn, lift and
    // draw into the rift. Leave the last half-second to the closing seal.
    glb.clip("Escape",3.2,48,[&](auto& p,double u){
        pose(p,Mode::Hurt,ease(u/.36));
        const double wind=sin(pi*clamp((u-.112)/.315));
        const double turnAway=ease((u-.28)/.47);
        const double takeoff=ease((u-.369)/.39);
        const double close=ease((u-.572)/.255);
        const double hang=sin(pi*clamp((u-.343)/.429));
        double pitch=.23*wind,yaw=.16*wind,roll=.09*wind,raise=0;
        switch(id){
        case 0: yaw+=pi*turnAway; pitch-=.47*hang; raise=.85*hang; break;
        case 1: yaw-=tau*turnAway; roll-=.63*hang; raise=1.13*hang; break;
        case 2: yaw+=2*tau*turnAway; roll=.31*hang; raise=1.18*hang; break;
        case 3: yaw-=.77*turnAway; pitch+=.67*hang; roll=-.27*wind; break;
        case 4: yaw-=2*tau*turnAway; pitch-=.31*hang; raise=.64*hang; break;
        case 5: yaw+=pi*turnAway; pitch-=.57*hang; raise=.34*hang; break;
        }
        const double size=1-.992*close;
        auto& o=p[base];
        o.q=ry(yaw)*rx(pitch)*rz(roll);
        o.s=V{1+.113*wind,1-.212*wind+.12*hang,1+.128*wind}*size;
        o.p=o.p+V{0,raise+(id==3?.095:1.48)*takeoff,-.41*hang};
        for(auto [up,lo,wrist,s]:arms){
            p[up].q=rz(s*(.71*hang+.23*wind))*p[up].q;
            p[lo].q=rx(-.41*wind)*p[lo].q;
        }
    });
}
}
