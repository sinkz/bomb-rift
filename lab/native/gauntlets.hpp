#pragma once
#include "wardens.hpp"
namespace forge {
inline void Warden::fists(){
    const auto ink=Paint(black);
    for(const auto& [arm,elbow,fist,hip,foot,s]:limbs){
        const auto tag=suffix(s);
        const auto pivot=[&](int k){return rig.joints[k].pivot;};
        const V a=pivot(arm),b=pivot(elbow),c=pivot(fist);
        bone=arm;
        barrel(dark,a,b,.193,.162);
        ball(ink,a,.27,12);
        place(a,rz(-.21*s),[&]{
            if(id==2){
                loft(edge,{},{{-.12,.197},{-.079,.264},{.117,.268},{.257,.147}},10);
                for(int i=0;i<3;i++){
                    V p{s*(.052+.047*i),.148,-.161+.167*i};
                    sweep(i==1?glow:plate,{{p,.103,.047},{p+V{s*.21,.196,-.058},.133,.069},
                      {p+V{s*(.31+.086*i),.422,-.16},.083,.038},{p+V{s*(.37+.08*i),.587,-.281},.005}},6,Z,false);
                }
            }else if(id==3){
                orb(base,{0,-.021,0},{.349,.318,.398},{},10,7,.76,false);
                for(int i=0;i<5;i++){
                    double q=i*2.4;
                    orb(i%2?plate:Paint(0x368437),{.199*sin(q),.185,.253*cos(q)},{.219,.17,.231},ry(q),9,5,.77,false);
                }
                sweep(0xf95856,{{{.157*s,.15,.19},.09},{{.246*s,.325,.263},.069},{{.278*s,.456,.289},.002}},7,Y,false);
            }else if(id==5){
                orb(plate,{0,0,0},{.345,.322,.412},{},10,6,.659,false);
                for(int i=-1;i<=1;i++){
                    V o={s*.11,.163,i*.198};
                    const double h=i==0?.659:.414;
                    sweep(i==0?edge:plate,{{o,.153,.14},{o+V{s*.17,.15,.0},.145,.131},
                      {o+V{s*.23,h*.73,.022},.114,.089},{o+V{s*.311,h,.038},.007}},5,Z,false);
                }
            }else{
                loft(id==4?plate:base,{},{{-.233,.309,.365},{-.094,.401,.444},{.146,.367,.419},
                    {.265,.288,.334},{.331,.099,.122}},12,.61,{},false);
                loft(edge,{},{{-.185,.351,.409},{-.144,.41,.458},{-.092,.413,.462},{-.073,.383,.431}},12,.61);
                if(id==0)jewel(plate,{0,.324,0},{.133,.2,.136},ry(.734));
                if(id==1)block(dark,{.065*s,.276,.026},{.21,.088,.296},rz(-s*.064));
                if(id==4)bolt(ink,{s*.344,.042,0},.145,ry(s*pi*.5));
            }
            const V cap={0,0,id==2?.236:.386};
            barrel(dark,cap,cap+Z*.066,.133,.148,10);
            ring(edge,cap+Z*.07,.121,.024,{},1.,12,5);
            jewel(glow,cap+Z*.08,{.077,.103,.047});
        });
        bone=elbow;
        ball(dark,b,.188);
        barrel(ink,b-Y*.062,c,.221,.216);
        const V fore=lerp(b,c,.63);
        if(id==2){
            loft(base,fore,{{-.24,.213,.245},{-.141,.278,.271},{.059,.224,.235},{.166,.157,.182}},12,.84,rx(-.42));
            ring(edge,fore+Y*.057,.232,.035,rx(1.149),1,12,5);
        }else if(id==3){
            loft(base,fore,{{-.277,.323,.322},{-.231,.381,.396},{.136,.367,.383},
              {.246,.31,.323}},9,.95,rx(-.4),false);
            for(int j=0;j<9;j++){
                const double a0=j*tau/9;
                place(fore,rx(-.4)*ry(a0),[&]{
                    block(j%3?Paint(0xb16232):dark,{0,-.012,.362},{.054,.204,.034},rz(.125*sin(a0)),.19,8);
                    if(j%3==2)jewel(eyes,{0,.029,.397},{.044,.098,.06});
                });
            }
        }else{
            const double r=id==1?.385:id==5?.379:.349;
            loft(base,fore,{{-.271,r-.044},{-.222,r},{.037,r+.02},{.213,r-.03}},12,.658,rx(-.348),false);
            for(double dy:{-.175,.141})
                loft(edge,fore+V{0,dy,-dy*.326},{{-.059,r+.008},{-.038,r+.035},{.049,r+.018},{.062,r}},
                    12,.599,rx(-.348));
            if(id==0){
                for(int j=-1;j<=1;j++)jewel(j?plate:glow,fore+V{.144*j,.019,.37-.022*abs(j)},{.058,.099,.052});
            }else if(id==1){
                for(int j=-2;j<=2;j++)block(glow,fore+V{.126*j,.0,.403-.01*abs(j)},{.032,.097,.029},rx(-.393)*rz(-s*.161));
            }else if(id==4){
                const V rotor=fore+Z*.358;
                barrel(dark,rotor,rotor+Z*.07,.201);
                const int coil=joint("Rotor"+tag,elbow,rotor);
                ring(glow,rotor+Z*.081,.16,.024,{},1,16,5);
                for(int i=0;i<4;i++){
                    auto q=rz(i*pi/2);
                    block(edge,rotor+q*(Y*.109)+Z*.096,{.035,.066,.023},q*rz(.27));
                }
                bolt(plate,rotor+Z*.119,.078);
                details.push_back([s,coil](auto& p,const Cue& cue){
                    p[coil].q=rz(s*(cue.t*(1+2*cue.walk)+1.51*cue.raise+6*cue.slam));
                });
            }else if(id==5){
                jewel(glow,fore+Z*.389,{.082,.15,.08});
                for(double x:{-.148,.148})jewel(edge,fore+V{x,-.036,.359},{.072,.097,.059});
            }
        }
        bone=fist;
        place(c,rx(-.171)*ry(-s*.074),[&]{
            const double r=id==2?.208:id==5?.342:id==1?.348:.309;
            if(id==0){
                // A pair of bronze handbells. The clappers recoil independently.
                loft(edge,{},{{-.211,.372},{-.142,.367},{.015,.282},{.142,.251},{.242,.164}},14,1,rx(-.312));
                ring(rim,{0,-.145,.039},.364,.035,rx(pi/2-.312),1,18,5);
                const int clapper=joint("Clapper"+tag,fist,{0,-.025,0});
                rod(bronze,{0,-.03,.005},{0,-.247,.084},.042);
                ball(glow,{0,-.276,.086},.133);
                details.push_back([s,clapper](auto& p,const Cue& m){
                    p[clapper].q=rx(.15*sin(2*m.t)+.91*m.slam-.36*m.raise)*rz(s*.112*sin(m.t));
                });
                return;
            }
            block(dark,{0,-.166,.123},{r,.218,r-.014},{},.53);
            for(int i=-1;i<=1;i++){
                const double k=i*.627*r;
                const auto paint=id==3?base:(id==4?edge:plate);
                block(paint,{k,-.207,r+.063},{r*.284,.154,.129},rx(-.147),.312,10);
                if(id==5||id==3||id==2){
                    sweep(id==5?edge:id==2?glow:rim,{{{k,-.218,r+.115},.078,.073},
                        {{k,-.296,r+.209},.057,.061},{{k,-.39,r+.25},.007}},6,X,false);
                }else{
                    bolt(id==1?edge:dark,{k,-.184,r+.199},r*.166);
                }
            }
            orb(id==2?edge:base,{-s*r,-.084,r*.783},{.102,.146,.146},rz(-s*.37),10,6,.649);
        });
    }
}
}
