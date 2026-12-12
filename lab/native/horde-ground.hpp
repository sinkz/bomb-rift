#pragma once
#include "horde.hpp"

namespace forge {
void Critter::jelly(){
    const Paint gel=enamel(0xa846f7),spot=enamel(0xe290ff);
    loft(gel,{},{{.017,.303,.291,0,0,.28},{.067,.426,.399,0,0,.36},{.176,.478,.453,0,0,.68},
        {.39,.445,.43},{.521,.419,.4},{.646,.354,.32,0,-.02,1.21},{.78,.212,.18,0,-.04,1.32},
        {.825,.123,.106,.013,-.04,1.46}},16);
    for(int i=0;i<7;i++){
        double a=tau*(i+.5)/7;
        bead(gel.tint(.82),{.388*sin(a),.137,.385*cos(a)},{.17,.127,.151},ry(a),10);
        if(i>0&&i<6)bead(i%2?spot:lit(0xaf50ff),{.433*sin(a),.425+.044*cos(3*a),.413*cos(a)},
             {.055,.064,.026},ry(a),7);
    }
    face(body,{0,.53,.349},.153,.106);
    bead(ink,{0,.345,.421},{.098,.061,.033});
    bead(enamel(0xff649c),{0,.324,.443},{.061,.034,.018});
    bead(shine,{-.179,.709,.154},{.084,.03,.058},rz(.587)*rx(-.52));
    bead(spot,{-.084,.762,.137},{.035,.022,.036});
    for(double s:sides){
        const int bud=joint("Bubble"+suffix(s),body,{s*.295,.779,-.073});
        ball(spot,rig.joints[bud].pivot,.061+.016*s,7);
        ball(lit(0xf780ff),{s*.38,.681,-.136},.036,6);
        animate.push_back([s,bud](Frames& p,const Phase& k){
            p[bud].p.y+=s*(.074*k.breath-.114*k.walk)+.159*k.draw+.072*k.snap;
            p[bud].p.x+=s*(.041*k.breath+.123*k.snap);
        });
    }
    const int tip=joint("Dew",body,{0,.714,-.04});
    sweep(gel,{{{0,.69,-.04},.167},{{0,.81,-.04},.149},{{.056,.918,-.043},.101,0,1.26},
        {{.151,.988,-.05},.055,0,1.69},{{.183,1.068,-.027},.003}},11);
    animate.push_back([this,tip](Frames& p,const Phase& k){
        double a=.045*k.breath+.218*k.bounce-.217*k.snap-.19*k.draw-.14*k.hurt;
        p[origin].s={1-a*.71,1+a,1-a*.71};
        p[origin].p.y=.227*k.bounce+.106*k.snap;
        p[body].q=rx(.19*k.bounce+.29*k.snap)*rz(k.walk*.118);
        p[tip].q=rx(-.294*k.bounce-.531*k.draw)*rz(-.27*k.breath-.38*k.walk);
    });
}
void Critter::charger(){
    const Paint magma=enamel(0xe94614),basalt{0x612337},blaze=lit(0xff8718);
    orb(magma,{0,.448,0},{.395,.335,.375},{},14,8,.796);
    orb(basalt,{0,.273,.039},{.362,.191,.358},{},12,6,.71);
    face(body,{0,.526,.329},.148,.096,.34,true,.31);
    bead(ink,{0,.336,.389},{.195,.067,.056});
    for(int i=0;i<3;i++){
        const double dy=.343+i*.099;
        sweep(basalt,{{{-.216,dy+.066,-.263},.018},{{0,dy,-.375},.033},
            {{.216,dy+.066,-.263},.018}},7);
    }
    for(double s:sides){
        // Swept tips read over the leading edge of the charge indicator.
        bone=body;
        sweep(rim,{{{.104*s,.29,.417},.046},{{.127*s,.351,.449},.043},{{.135*s,.409,.477},.003}},8);
        sweep(basalt,{{{.235*s,.636,0},.127},{{.38*s,.692,.01},.136},{{.456*s,.754,.044},.106}},8,X,false);
        sweep(gold,{{{.434*s,.739,.038},.112},{{.483*s,.836,.083},.088},{{.48*s,.906,.132},.062},
            {{.425*s,.997,.175},.001}},9,X,false);
        block(ink,{.147*s,.641,.365},{.151,.039,.047},ry(.32*s)*rz(.33*s),.32,8);
        for(int i=0;i<3;i++){
            double z=.118-.134*i;
            Q q=ry(s*pi*.5)*rz(s*.289);
            bead(basalt,{.361*s,.447,z},{.074,.141,.057},q);
            bead(blaze,{.407*s,.447,z},{.029,.094,.017},q);
        }
        int foot=joint("Claw"+suffix(s),body,{s*.234,.209,.127});
        orb(basalt,{s*.24,.151,.135},{.187,.14,.236},{},10,6,.71);
        for(int i=0;i<2;i++)
            rod(gold,{s*(.175+i*.117),.103,.287},{s*(.177+i*.136),.059,.421},.066,.014,6,false);
        animate.push_back([s,foot](Frames& p,const Phase& k){
            p[foot].p.y+=max(0.,k.walk*s)*.124;
            p[foot].p.z+=k.walk*s*.114;
            p[foot].q=rx(-max(0.,k.walk*s)*.32);
        });
    }
    const int plume=joint("Flame",body,{0,.576,-.104});
    for(int i=-1;i<=1;i++){
        const double x=.184*i,h=i==0?1.18:.981;
        sweep(blaze,{{{x,.619,-.093},.149},{{x,.778,-.089},.171,.143},
            {{x,.876,-.156},.127,.102},{{x*1.11,(h+.882)*.5,-.243},.071,.054},
            {{x*1.41,h,-.203},.003}},8,X,false);
        sweep(eyes,{{{x,.663,.063},.073},{{x,.805,.034},.078,.051},{{x,.935,-.139},.003}},8);
    }
    animate.push_back([this,plume](Frames& p,const Phase& k){
        p[body].q=rx(-.204*k.draw+.379*k.snap+.16*k.bounce)*rz(-.133*k.walk);
        p[body].p.y+=.026*k.breath+.112*k.bounce;
        p[origin].s.y=1-.135*k.draw+.049*k.snap;
        p[plume].q=rx(-.382*k.snap-.27*k.bounce+.15*k.breath)*rz(.16*k.walk);
        p[plume].s.y=1+.35*k.draw+.154*k.breath-.235*k.snap;
    });
}
} // namespace forge
