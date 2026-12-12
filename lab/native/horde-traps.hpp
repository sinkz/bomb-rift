#pragma once
#include "horde.hpp"

namespace forge {
void Critter::fungus(){
    const Paint stem{0xffd399},leaf=enamel(0x288c48),seed=lit(0xdafe64);
    loft(stem,{},{{.052,.187,.182,0,0,.48},{.114,.301,.269,0,0,.74},{.29,.319,.298},
        {.527,.23,.223},{.755,.267,.24}},13);
    face(body,{0,.421,.229},.116,.073,.199);
    bead(ink,{0,.318,.294},{.048,.024,.021});
    for(double s:sides){
        for(int i=0;i<3;i++)
            jewel(i==1?leaf:enamel(0x80bf36),{.306*s,.287,.103-i*.108},{.071,.192,.085},
                rz(-.62*s)*rx(.38-.38*i));
        bead(enamel(0xfe7731),{.193*s,.341,.213},{.052,.023,.021},ry(.731*s));
        int foot=joint("Root"+suffix(s),body,{s*.192,.188,0});
        bead(leaf,{s*.203,.121,.038},{.158,.118,.193});
        animate.push_back([s,foot](Frames& p,const Phase& k){
            p[foot].p.y+=.094*max(0.,s*k.walk);
            p[foot].p.z+=.091*k.walk*s;
        });
        bone=body;
    }
    int crown=joint("Cap",body,{0,.656,-.022});
    // Shorter front lip so the eyes stay visible from above.
    place({0,.648,-.037},rx(-.188),[&](){
        loft(0xffbf68,{},{{-.099,.264,.237,0,0,.62},{-.026,.489,.428},
            {.022,.546,.489},{.057,.506,.471}},16);
        loft(leaf,{},{{.015,.492,.431,0,0,.51},{.047,.553,.498,0,0,.728},{.12,.554,.487},
            {.235,.492,.427,0,0,1.2},{.363,.308,.29,0,0,1.45},{.413,.092,.117}},16);
        for(int i=0;i<9;i++){
            double a=i*tau/9;
            place({.395*sin(a),.286,.356*cos(a)},ry(a)*rx(-.955),[&](){
                bead(i%3==1?0xff5d3e:0xffdb4f,{},{.067,.081,.039});
            });
            jewel(0xfbf785,{.531*sin(a+.35),.119,.461*cos(a+.35)},{.046,.046,.035},ry(a+.35));
        }
        bead(enamel(0xfc5135),{0,.413,0},{.187,.129,.172},{},10);
        bead(shine,{-.081,.503,.071},{.051,.027,.045});
        for(double s:sides){
            sweep(seed,{{{s*.116,.386,-.028},.062},{{s*.206,.451,-.039},.078,.054},
                {{s*.279,.544,-.078},.062,.041},{{s*.353,.592,-.133},.004}},7,X,false);
        }
    });
    animate.push_back([this,crown](Frames& p,const Phase& k){
        p[body].q=rz(-.11*k.walk)*rx(.069*k.bounce);
        p[body].p.y+=.031*k.breath+.077*k.bounce;
        p[crown].q=rz(-.097*k.breath+.161*k.walk)*rx(.204*k.snap-.139*k.draw);
        p[crown].p.y+=.12*k.draw-.08*k.snap;
        p[crown].s={1+.173*k.draw-.136*k.snap,1+.14*k.snap,1+.173*k.draw-.136*k.snap};
    });
}
void Critter::coffer(){
    const Paint oak{0x8b3632},wood{0xbe542c},lip{0x3e101e},pink=lit(0xf13b70);
    const auto plank=[&](int hinge,bool upper){
        bone=hinge;
        double y=upper?.578:.24,edge=upper?.453:.394;
        block(oak,{0,y,0},{.41,upper?.146:.157,.3},{},.21,12);
        block(wood,{0,y,0},{.414,.079,.304},{},.12,12);
        for(double s:sides){
            block(gold,{.305*s,y,0},{.049,upper?.16:.176,.328},{},.41,8);
            for(double d:sides)bead(bronze,{s*.305,y,d*.329},{.026,.028,.019}, {},6);
        }
        block(gold,{0,edge,0},{.44,.034,.34},{},.38,12);
        block(lip,{0,upper?.437:.412,0},{.39,.032,.289},{},.21,12);
        for(int i=-3;i<=3;i++){
            double x=.103*i+(upper?0:.05);
            if(!upper && i==3)continue;
            V a{x,upper?.426:.425,.252};
            rod(0xfff3c7,a,a+V{-.009,(upper?-1:1)*(abs(i)==2?.128:.09),.031},.05,.003,7);
        }
    };
    plank(body,false);
    for(double s:sides){
        bead(ink,{.274*s,.084,.042},{.127,.082,.228});
        ring(gold,{.44*s,.25,0},.082,.022,ry(pi/2),1,11,5);
    }
    block(gold,{0,.266,.342},{.104,.123,.038},{},.5,8);
    bead(ink,{0,.294,.381},{.045,.044,.013});
    block(ink,{0,.246,.38},{.024,.044,.01},{},.1,8);
    const int lid=joint("Lid",body,{0,.43,-.292});
    plank(lid,true);
    for(double s:sides){
        block(bronze,{.184*s,.439,-.344},{.114,.061,.048},{},.39,8);
        jewel(lip,{.135*s,.58,.317},{.098,.051,.026},rz(.227*s));
        jewel(eyes,{.135*s,.58,.337},{.059,.021,.018},rz(.227*s));
    }
    // The eyes and tongue are tucked entirely inside when disguised.
    // Closing retracts them before the upper and lower teeth interlock.
    int throat=joint("Throat",body,{0,.343,-.128});
    orb(ink,{0,.57,-.076},{.323,.241,.184},{},10,7,.788);
    face(throat,{0,.609,.078},.128,.083,.139,true,.306);
    int tongue=joint("Tongue",throat,{0,.479,.051});
    sweep(pink,{{{0,.461,.021},.084,.044},{{0,.555,.266},.103,.034},
        {{0,.54,.384},.093,.036},{{-.019,.485,.481},.087,.04},
        {{-.036,.427,.509},.068,.031},{{-.027,.415,.53},.023,.017}},9);
    animate.push_back([this,lid,throat,tongue](Frames& p,const Phase& k){
        double bite=max({k.hide,k.snap,k.draw});
        double gape=(.918+.093*k.breath+.11*k.bounce)*(1-bite);
        p[lid].q=rx(-gape);
        p[throat].s.y=1-.913*ease((bite-.08)/.86);
        p[throat].s.z=1-.635*bite;
        p[tongue].s=one*(1-.99*ease(bite/.384));
        p[tongue].q=ry(.128*k.breath+.193*k.walk)*rx(-.092*k.breath);
        p[body].q=rz(.083*k.walk)*rx(.166*k.snap);
        p[body].p.y+=.141*k.bounce+.047*k.snap;
    });
}
} // namespace forge
