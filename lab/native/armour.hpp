#pragma once
#include "wardens.hpp"
namespace forge {
inline void Warden::body(){
    const double d=spec.depth;
    const bool wisp=id==2,wood=id==3;
    const auto ink=Paint(black),trim=id==5?plate:edge;
    const double r=spec.breadth-.21;
    bone=torso;
    loft(dark,{},{{.42,.338,.287},{.68,.423,.34},{1.19,r,d},{1.425,r+.043,d-.01},{1.553,.383,.311}},14,.62);
    // Collar, raised shoulder yoke and lower overlapping breast plates.
    for(int k=0;k<3;k++){
        const double y=.574+.243*k;
        double w=r-.12+.073*k;
        loft(wood?base:k==2?plate:base,{},{{y,w-.08,d-.116,0,0,.52},{y+.086,w+.021,d-.027},
            {y+.331,w+.082,d+.009},{y+.391,w-.023,d-.08}},12,wisp?.87:.52,{},wood);
    }
    loft(edge,{},{{.513,r-.132,d-.092},{.568,r-.068,d-.041},{.641,r-.058,d-.033},
      {.666,r-.123,d-.065}},14,.57);
    barrel(ink,{0,1.434,0},{0,1.706,0},.354);
    loft(trim,{},{{1.397,.473,.377},{1.437,.573,.454},{1.523,.546,.46},{1.553,.49,.387}},16,.68);
    for(double s:{-1.,1.}){
        plateShield(s,r,d);
        // Fluted rear canister and handle, also visible over the shoulder.
        const V tail={s*.325,1.102,-d+.02};
        block(dark,tail,{.166,.332,.121},rz(s*.143));
        barrel(trim,tail+V{0,-.22,-.092},tail+V{0,.235,-.092},.088);
        for(double j:{-.183,.187})barrel(plate,tail+V{0,j-.04,-.092},tail+V{0,j+.04,-.092},.121);
    }
    ring(dark,{0,1.031,d},.301,.109,{},1.,18,6);
    ring(trim,{0,1.033,d+.074},.312,.051,{},1.,16,6);
    ring(glow,{0,1.034,d+.121},.247,.014,{},1.,24,5);
    for(int j=0;j<8;j++){
        const double a=j*pi/4;
        if(j%2==0)bolt(rim,{.311*cos(a),1.032+.311*sin(a),d+.125},.034);
    }
    bone=heart;
    // The same socket carries a different moving crest in every suit.
    place({0,1.032,d+.118},{},[&]{
        barrel(ink,{0,0,-.113},{0,0,.013},.229,-1,16);
        if(id==0){
            loft(glow,{},{{-.067,.181,.086},{-.022,.119,.081},{.104,.108,.057},{.155,.061,.045}},12);
            ball(eyes,{0,-.128,.033},.057);
            ring(edge,{0,.15,0},.043,.015);
        }else if(id==1){
            orb(glow,{0,0,.014},{.192,.198,.048});
            for(int j=-2;j<=2;j++){
                const double h=.166-.029*abs(j);
                block(base,{j*.076,0,.059},{.018,h,.026},{},.1,8);
                block(eyes,{j*.076,-.016,.089},{.011,.026,.009},{},.1,8);
            }
        }else if(id==2){
            for(double s:{-1.,1.})
                sweep(edge,{{{0,-.151,.013},.044},{{s*.151,-.048,.035},.048},
                    {{s*.194,.125,.052},.007}},7,Z,false);
            ball(glow,{0,.046,.053},.128);
            ball(hot(0xffffff),{-.043,.094,.151},.03);
        }else if(id==3){
            for(int j=0;j<5;j++){
                const Q q=rz(j*tau/5);
                orb(glow,q*V{0,.124,.043},{.069,.105,.047},q,8,5);
            }
            ball(eyes,{0,0,.083},.087);
        }else if(id==4){
            sweep(glow,{{{.135,.193,.04},.005},{{-.059,.003,.046},.07},
                {{.054,-.006,.054},.071},{{-.119,-.185,.047},.005}},6,Z,false);
        }else{
            for(int j=0;j<6;j++){
                const Q q=rz(j*pi/3);
                jewel(glow,q*V{0,.145,.033},{.039,.088,.017},q);
            }
            jewel(edge,{0,0,.058},{.106,.109,.07},{},6);
        }
    });
    for(const auto& limb:limbs){
        const double s=limb.side;
        bone=limb.thigh;
        const V hip={s*.334,.639,-.016}, knee={s*.367,.303,.057};
        rod(ink,hip,knee,.162,.133);
        barrel(trim,lerp(hip,knee,.37),lerp(hip,knee,.772),.183,.158);
        bone=limb.ankle;
        const V foot{s*.369,.04,.052};
        place(foot,ry(s*.136),[&]{
            if(wisp){
                loft(base,{},{{.008,.043,.067,0,-.283},{.137,.139,.177,0,-.169},
                    {.205,.159,.199,0,0},{.412,.133,.155,0,.043}},12,.82,rx(.135));
                ring(edge,{0,.321,.025},.155,.026,rx(pi/2),1,12,6);
                jewel(glow,{0,.202,.172},{.057,.108,.038});return;
            }
            const double toe=id==5?.384:.346;
            block(ink,{0,.051,.042},{.261,.085,toe}, {},.47);
            block(base,{0,.183,.027},{.255,.18,toe-.006},{},.34);
            block(plate,{0,.164,.216},{.271,.128,toe-.172},rx(.168),.32);
            barrel(dark,{0,.271,0},{0,.393,0},.21,.235);
            barrel(trim,{0,.327,0},{0,.417,0},.246);
            if(wood||id==5){
                for(int j=-1;j<=1;j++)
                    sweep(wood?rim:edge,{{{j*.157,.19,.342},.077,.089},{{j*.166,.139,.422},.068,.064},
                          {{j*.174,.047,.501},.009,.016}},6,X,false);
            }else{
                for(double j:{-.121,.121})bolt(trim,{j,.174,toe+.029},.037);
            }
        });
    }
}

inline void Warden::plateShield(double s,double r,double d){
    const V top{s*(r+.032),1.428,d*.4},low{s*.231,1.245,d+.059};
    sweep(id==3?plate:edge,{{top,.099,.076},{lerp(top,low,.42)+V{0,.027,.068},.092,.063},{low,.044,.055}},8,Y,false);
    for(int j=0;j<2;j++)
        bolt(j?glow:rim,{s*(r-.106-.043*j),1.32-.477*j,d*.729},.047);
    block(dark,{s*.29,.641,d-.033},{.082,.136,.064},rz(-s*.153));
    jewel(glow,{s*.29,.643,d+.035},{.051,.079,.024});
}

inline void Warden::helm(){
    bone=head;
    const bool wisp=id==2,wood=id==3;
    const auto ink=Paint(black);
    const double broad=id==0?.636:wisp?.478:id==4?.505:.576, radius=wisp?.487:.532;
    // Shaded lower rim, recessed glass and a high brow visible to the arena camera.
    loft(base,{0,1.883,.054},{{-.333,.329,.334},{-.228,broad-.036,radius-.027},
      {.038,broad,radius},{.209,broad-.014,radius},{.331,broad-.171,radius-.136}},16,.63);
    loft(ink,{0,1.872,.087},{{-.205,broad-.063,radius-.026},{-.146,broad+.008,radius+.004},
        {.141,broad+.023,radius+.012},{.213,broad-.015,radius}},18,.744);
    loft(id==5?plate:edge,{0,1.705,.078},{{-.072,broad-.069,radius-.052},
      {-.034,broad+.032,radius+.024},{.023,broad+.006,radius+.02}},16,.633);
    for(double s:{-1.,1.}){
        V p={s*(broad-.026),1.864,.083};
        barrel(dark,p-X*(s*.035),p+X*(s*.128),.181);
        barrel(wood?plate:edge,p+X*(s*.13),p+X*(s*.166),.146);
        bolt(plate,p+X*(s*.174),.089,ry(s*pi/2));
        if(id!=2)block(dark,{s*.439,1.836,.43},{.075,.165,.108},ry(s*.52));
        block(id==1?edge:plate,{s*.246,1.989,.574},{.232,.048,.056},ry(s*.217)*rz(s*.264),.18,8);
        bone=lids;
        const double y=id==5?1.863:1.869;
        const Q angle=ry(s*.179)*rz(s*(id==3?.12:.27));
        orb(id==1?glow:eyes,{s*.21,y,.622},{.153,.068,.042},angle,12,6,.52);
        orb(hot(0xfffcea),{s*.181,y+.011,.657},{.093,.031,.009},angle,10,5,.63);
        bone=head;
    }
    if(id==0){
        // Bell crown with a chased zigzag border, rivets and a swinging handle.
        loft(edge,{0,2.017,.03},{{-.044,.69,.611},{.037,.711,.659},{.184,.579,.558},
            {.362,.528,.50},{.521,.417,.398},{.634,.237,.228},{.662,.099}},24);
        for(int i=0;i<12;i++){
            const double a=i*pi/6;
            const Q q=ry(a);
            place(q*V{0,2.058,.662}+Z*.031,q,[&]{bolt(bronze,{0,0,0},.044);});
        }
        for(double y:{2.113,2.173})ring(y<2.14?bronze:rim,{0,y,.035},y<2.14?.665:.611,.024,rx(pi/2),.94,24,6);
        barrel(bronze,{0,2.584,.054},{0,2.739,.054},.139,.114);
        const int handle=joint("BellLoop",head,{0,2.672,.054});
        ring(edge,{0,2.818,.054},.164,.047,{},1.18,20,6);
        details.push_back([handle](auto& p,const Cue& m){p[handle].q=rx(.19*sin(2*m.t)+.73*m.slam-.42*m.raise);});
        bone=head;
        for(int i=-1;i<=1;i++) jewel(i?rim:glow,{i*.143,2.33,.554-.025*abs(i)},{.058,.106,.059});
    }
    if(id==1){
        loft(plate,{0,2.096,.04},{{-.133,.574,.513},{-.049,.627,.573},{.104,.569,.532},
            {.212,.463,.44},{.25,.363}},12,.56,{},false);
        for(int i=-1;i<=1;i++){
            const double x=i*.188;
            block(dark,{x,2.338,.04},{.068,.022,.241});
            block(glow,{x,2.366,.04},{.034,.013,.201});
        }
        block(base,{0,1.696,.562},{.221,.105,.105},rx(.09));
        for(int i=-2;i<=2;i++)block(glow,{i*.076,1.695,.669},{.018,.061,.013},rz(.078*i),.05,8);
        for(double s:{-1.,1.}){
            block(dark,{s*.427,2.184,.304},{.07,.21,.157},rz(-s*.326));
            bolt(edge,{s*.423,2.242,.464},.066);
        }
    }
    if(wisp){
        loft(base,{0,1.968,0},{{-.3,.604,.522},{-.021,.632,.62},{.179,.611,.639},
          {.493,.454,.483,0,-.083},{.667,.326,.378,0,-.163},{.848,.187,.255,0,-.385},
          {.937,.052,.047,0,-.662}},18,.81,{},true);
        // Keep the hood open at the face. A low-set cowl frames the lower visor.
        for(double s:{-1.,1.}){
            const vector<V> cord{{s*.407,1.594,.419},{s*.51,1.78,.411},{s*.477,1.996,.504},
                {s*.276,2.174,.623},{0,2.287,.623}};
            wire(edge,cord,.041);
            wire(plate,{{s*.554,1.654,.314},{s*.56,2.034,.403},{s*.28,2.351,.537},{0,2.51,.401}},.029);
        }
        jewel(edge,{0,2.25,.648},{.154,.236,.068});
        jewel(glow,{0,2.246,.716},{.093,.154,.058});
    }
}
}
