#pragma once
#include "spark.hpp"

// Each trophy is one switchable rigid attachment on the same helmet.
// Everything behind the near-side badge is fitted to the outer ear disc.
// No material swaps, palettes, stats or wardrobe meshes are shared.
namespace forge {
inline void Spark::insignia(){
    constexpr array colors{0xd08aff,0xff4b12,0x2ef3f0,0xff2464,0x45e6fc,0x95efff};
    constexpr array enamelColors{0x7745b4,0xd82f13,0x0b7898,0x568d18,0x3653b2,0x4c89ee};
    for(int i=0;i<6;i++){
        joint("Crest"+std::to_string(i+1),head,{0,1.014,-.023},true);
        const auto light=Paint(colors.at(i)), shade=Paint(enamelColors.at(i));
        for(double s:{-1.,1.}){
            const V p{s*.532,1.014,-.023};
            // Pins cover the central fastener. The brass rim stays visible.
            place(p,ry(s*pi/2),[&]{
                barrel(ink,{0,0,-.028},{0,0,.019},.119,.11,12);
                barrel(i==5?shine:gold,{0,0,.006},{0,0,.033},.111,.094,10);
                jewel(shade,{0,0,.035},{.085,.084,.043},{},6);
                jewel(light,{0,.009,.062},{.056,.063,.043});
            });
            place(p,{},[&]{
                if(i==0){
                    // Morthos, a pair of arched brass bell hangers.
                    sweep(gold,{{{0,.017,.044},.038},{{s*.035,.193,-.005},.034},
                        {{s*.037,.275,-.128},.038},{{s*.014,.233,-.224},.026}},7,X,false);
                    loft(gold,{s*.013,.123,-.232},{{-.053,.112},{-.026,.106},{.021,.073},
                        {.077,.063},{.107,.031}},12,.964,rx(-.26));
                    ball(light,{s*.011,.041,-.22},.043);
                    ring(shade,{s*.013,.131,-.234},.087,.013,rx(pi/2-.26),1,12,5);
                }else if(i==1){
                    // Vulkar, three upswept tongues of fire.
                    for(int j=0;j<3;j++){
                        double h=.393-.097*j;
                        sweep(j==1?honey:shade,{{{-.01*s,.028,-.029},.063,.057},
                            {{s*.05,.161-.051*j,-.081-.045*j},.074,.053},
                            {{s*.036,h*.74,-.114-.109*j},.057,.032},
                            {{s*.054,h,-.175-.127*j},.002}},6,Z,false);
                    }
                    sweep(gold,{{{s*.061,.038,-.015},.047},{{s*.086,.176,-.132},.036},{{s*.09,.29,-.119},.004}},6,Z);
                }else if(i==2){
                    // Nyxara, scalloped tide fins with a turquoise leading edge.
                    for(int j=0;j<3;j++){
                        const V a{.048*s,.174-.057*j,-.17-.084*j},
                            b{.096*s,.289-.087*j,-.283-.139*j};
                        sweep(j?shade:light,{{{.01*s,.01,-.048},.028,.082},{a,.038,.09},{b,.002}},6,X,false);
                        wire(light,{{.064*s,.039,-.041},a+X*(s*.036),b},.012,5);
                    }
                }else if(i==3){
                    // Briarok, rose blossoms and two leaves.
                    for(int j=0;j<2;j++)
                        sweep(shade,{{{.002*s,.051,-.014},.063},{{s*.042,.16-.044*j,-.107-.093*j},.097,.058},
                            {{s*.058,.316-j*.112,-.157-.18*j},.003}},6,Z,false);
                    const V bloom{s*.066,.13,-.054};
                    for(int j=0;j<5;j++){
                        V v=rz(j*tau/5)*Y;
                        orb(j%2?light:Paint(0xff7690),bloom+v*.071,{.057,.063,.044},rz(j*tau/5),8,6);
                    }
                    ball(gold,bloom+Z*.046,.047,9);
                }else if(i==4){
                    // Fulgra, bright twin equalizer fins.
                    for(int j=0;j<2;j++){
                        const V a{s*.024,.073,-.139*j-.011},b{s*.066,.34-.067*j,-.206-.18*j};
                        barrel(shade,a,b,.049,.035,9);
                        for(double u:{.22,.48,.74})
                            barrel(light,lerp(a,b,u),lerp(a,b,u+.158),.05,.046,8);
                        ball(gold,b,.052,10);
                    }
                    sweep(light,{{{s*.072,.239,-.126},.012},{{s*.125,.261,-.023},.022},
                        {{s*.087,.315,.009},.019},{{s*.127,.381,.044},.002}},5,Z,false);
                }else{
                    // Nivor, clear stepped shards.
                    for(int j=0;j<3;j++){
                        V b{s*(.042+.041*j),.209+.071*(j==1)-.054*j,-.173*j+.042};
                        sweep(j==1?light:shade,{{{0,.018,-.048},.057},{{s*.021,.122,-.101*j},.097,.063},
                            {b,.063,.053},{b+V{.019*s,.148,-.041},.001}},5,Z,false);
                        jewel(shine,b+V{.028*s,-.026,.019},{.032,.069,.039});
                    }
                }
            });
        }
    }
}
}
