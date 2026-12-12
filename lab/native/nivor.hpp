#pragma once
#include "music.hpp"
namespace forge {
inline void nivor(Character& b){
    const Paint deep=0x203467,sky=enamel(0x7fbef5),ice=enamel(0xc1e7ff),snow=0xe7f7ff,
        shade=0x5481b4,opal=lit(0x3ae9ff),slate=0x35569a,night=0x101932;
    b.bone=b.torso;
    b.orb(shade,{0,1.449,-.244},{1.155,.977,1.507},{},18,11,.844,false);
    b.orb(sky,{0,1.527,.361},{1.227,1.058,.816},{},18,10,.954,false);
    b.orb(ice,{0,1.33,-1.632},{.221,.22,.325},{},12,7,.899,false);
    // Layered tufts form an uninterrupted mantle beneath the keep.
    for(int j=0;j<18;j++){
        double a=j*tau/18;
        V normal{sin(a),0,cos(a)},side{cos(a),0,-sin(a)};
        for(int k=0;k<2;k++){
            V centre{0,1.288+.487*k,-.26},r{normal.x*1.121,0,normal.z*1.426};
            b.sweep(k?(j%2?ice:sky):(j%2?sky:shade),{{centre+r*.68+Y*.525,.191,.128},
                {centre+r*.99+Y*.205,.305,.176},{centre+r*1.072-Y*.168,.188,.146},
                {centre+r*1.065-Y*(.449+.116*sin(j*2.)),.001,.009}},7,side,false);
        }
    }
    auto tower=[&](V centre,double h,double r){
        b.loft(slate,centre,{{0,r*1.23},{h*.256,r},{h*.91,r*.942},{h,r*1.111}},8,.85,{},false);
        b.loft(ice,centre,{{h*.792,r*.971},{h*.87,r*1.167},{h,r*1.139}},8,.85,{},false);
        for(int k=0;k<6;k++){
            Q q=ry(tau*k/6);
            b.jewel(k%2?opal:0xbb95ff,centre+q*Z*(r*.973)+Y*(h*.602),
                {r*.181,h*.147,.036},q);
            b.block(sky,centre+q*Z*(r*.939)+Y*(h+.066),{r*.291,.097,r*.205},q);
        }
        b.sweep(sky,{{centre+Y*h,r*.882},{centre+Y*(h+.168),r*.73},
            {centre+Y*(h+r*2.32),.003}},7,X,false);
        b.rod(snow,centre+Y*(h+r*1.385),centre+Y*(h+r*2.336),r*.359,.001,7,false);
    };
    tower({0,1.931,-.636},1.721,.356);
    for(double s:sides){
        tower({s*.638,1.759,-.24},1.265,.258);
        tower({s*.817,1.791,-1.026},1.29,.198);
        tower({s*.382,1.797,-1.358},.885,.197);
        for(int j=0;j<4;j++){
            V p{.984*s,1.93,-.95+j*.388};
            b.sweep(j%2?sky:ice,{{p,.19},{p+V{.183*s,.509,.025},.168},
                {p+V{.339*s,.826+.184*sin(j*3.7),.093},0}},6,Z,false);
        }
    }
    b.jewel(deep,{0,1.094,1.278},{.458,.569,.197});
    b.jewel(sky,{0,1.096,1.386},{.357,.477,.166});
    b.jewel(opal,{0,1.135,1.517},{.211,.311,.129});
    b.bone=b.head;
    b.orb(sky,{0,1.919,1.139},{.873,.697,.686},{},16,10,.78,false);
    b.orb(ice,{0,2.113,1.268},{.69,.578,.551},{},16,8,.73,false);
    b.orb(night,{0,1.644,1.712},{.51,.326,.227},{},14,8,.77,false);
    for(double s:sides){
        V ear{s*.613,2.429,1.012};
        b.orb(sky,ear,{.241,.254,.159},rz(-s*.167),12,7,.9,false);
        b.orb(deep,ear+Z*.089,{.173,.189,.111},rz(-s*.167),12,7,.94,false);
        for(int j=0;j<4;j++){
            V a{s*(.366+.104*j),2.246-j*.049,1.564-j*.154};
            b.sweep(j%2?sky:snow,{{a,.139,.113},
                {a+V{.206*s,-.282,.046},.216,.162},
                {a+V{s*(.254+j*.079),-.759-j*.065,-.047},.007,.016}},7,{s,0,0},false);
        }
        auto eye=[&](double x,double y,double z){return V{s*x,y,z};};
        b.plate(deep,{eye(.069,2.062,1.824),eye(.224,1.877,1.811),
            eye(.534,1.934,1.777),eye(.624,2.198,1.683)},.14);
        b.plate(opal,{eye(.184,2.004,1.837),eye(.268,1.945,1.837),eye(.426,1.986,1.819),
            eye(.501,2.107,1.783)},.064);
        b.plate(snow,{eye(.036,2.038,1.89),eye(.5,2.157,1.774),eye(.766,2.27,1.575),
            eye(.32,2.39,1.744),eye(.043,2.228,1.855)},.194);
        b.orb(snow,eye(.192,1.746,1.853),{.256,.186,.219},rz(s*.028),13,7,.772);
        b.sweep(enamel(0xfff5d2),{{eye(.314,1.717,1.968),.081},
            {eye(.334,1.521,1.991),.063},{eye(.265,1.308,1.927),.006}},9,Y,false);
        for(int i=0;i<3;i++)b.ball(deep,eye(.188+.066*i,1.762-.053*(i%2),2.068),.022);
    }
    b.orb(night,{0,1.899,1.983},{.243,.136,.167},rx(-.08),10,6,.699,false);
    b.plate(0x334876,{{-.155,1.932,2.141},{0,1.963,2.155},{.155,1.932,2.141},{0,1.899,2.164}},.046);
    b.jewel(slate,{0,2.406,1.762},{.181,.322,.087});
    b.jewel(opal,{0,2.406,1.828},{.105,.211,.068});
    b.hinge("Jaw",b.head,{0,1.473,1.427},X,.387);
    b.orb(shade,{0,1.406,1.696},{.44,.153,.269},rx(.097),12,7,.716,false);
    for(int j=-1;j<2;j++)b.rod(snow,{j*.115,1.437,1.913},{j*.106,1.564,1.941},.046,.01,7,false);
    for(double s:sides)for(int j=0;j<=1;j++){
        double z=j==0?.822:-1.133;
        V a{s*.828,1.538,z*.69},m{s*1.039,.901,z-.137},f{s*1.075,.254,z+.087};
        Leg leg=b.leg(s,j,a,m,f);
        b.bone=leg.upper;
        b.orb(shade,a,{.555,.586,.517},{},12,7,.874,false);
        b.barrel(ice,a,m,.462,.394);
        b.bone=leg.lower;
        b.barrel(shade,m,f,.404,.366);
        for(int k=0;k<7;k++){
            Q q=ry(tau*k/7);
            V d=q*Z;
            b.sweep(k%2?snow:sky,{{m+d*.193+Y*.29,.184,.101},
               {m+d*.355+Y*.016,.191,.127},{m+d*.487-Y*.291+Z*.18,.008,.008}},7,q*X,false);
        }
        b.barrel(deep,lerp(m,f,.446),lerp(m,f,.692),.395);
        b.barrel(ice,lerp(m,f,.606),lerp(m,f,.719),.412);
        b.bone=leg.foot;
        b.orb(ice,f,{.465,.25,.475},{},14,8,.721,false);
        for(int k=-1;k<=1;k++){
            V p=f+V{k*.254,-.061,.32-.059*abs(k)};
            b.orb(sky,p,{.158,.184,.198},{},10,6,.79,false);
            b.sweep(deep,{{p+Z*.082,.091},{p+Z*.231-Y*.013,.067},
                {p+V{.032*k,-.161,.31},0}},8,X,false);
        }
    }
}
inline void organ(Character& b){
    const Paint ice=enamel(0x95d9ff),deep=0x232152,blue=metal(0x3c699d),opal=lit(0x54eaff);
    array<int,2> deck{};
    array<array<int,3>,2> keys{},digits{};
    array<array<int,4>,2> pipes{};
    for(double s:sides){
        int k=int(s>0);
        b.joint("Stand"+suffix(s),b.stage,{});
        b.sweep(blue,{{{s*1.606,.392,2.474},.166},{{s*2.336,.355,2.123},.202},
            {{s*2.279,.363,.883},.216},{{s*1.961,.408,-1.222},.265}},9);
        for(int i=0;i<4;i++){
            V p{s*(1.971+.137*i),.382,-1.28+i*.902};
            pipes[k][i]=b.joint("Resonator"+suffix(s)+std::to_string(i),b.stage,p);
            double h=3.18-i*.436;
            b.loft(ice,p,{{0,.183},{.23,.24},{h-.26,.158},{h,.217}},10,.99,{},false);
            b.barrel(blue,p+Y*(h-.37),p+Y*(h-.153),.221,.203);
            b.rod(gold,p+Y*(h-.167),p+Y*(h-.114),.225);
            b.ring(gold,p+Y*h,.217,.025,frontQ,1,12);
            b.rod(deep,p+Y*h,p+Y*(h+.013),.184);
            b.jewel(opal,p+V{0,h-.623,.178},{.081,.204,.052});
            b.barrel(blue,p,p+Y*.382,.273,.256);
            b.ring(opal,p+Y*.291,.263,.023,frontQ,1,12);
        }
        int board=deck[k]=b.joint("Keys"+suffix(s),b.stage,{});
        b.block(deep,-Y*.021,{.932,.144,.506});
        b.block(blue,-Y*.106,{.946,.066,.515});
        b.block(gold,-Y*.027,{.94,.025,.511});
        b.block(ice,{0,.129,-.441},{.947,.105,.087});
        for(int j=-4;j<=4;j++){
            double x=j*.194;
            if(abs(j)>1)b.block(enamel(0xf2ffff),{x,.168,.038},{.094,.051,.381});
            if(j<4 && (j<-2 || j>1))b.block(deep,{x+.097,.249,-.186},{.057,.063,.169});
            b.jewel(j%2?opal:ice,{x,-.094,.517},{.04,.061,.034});
        }
        for(double u:sides)b.jewel(ice,{u*.873,.283,-.442},{.096,.311,.084});
        for(int j=-1;j<=1;j++){
            keys[k][j+1]=b.joint("Triad"+suffix(s)+std::to_string(j+1),board,{});
            b.block(enamel(0xf4ffff),{.194*j,.168,.038},{.094,.051,.381});
            b.jewel(opal,{.194*j,.165,.423},{.047,.041,.018});
        }
        int paw=hands(b,board,s,{1,.396,-.233},1.284);
        b.orb(ice,{0,.227,-.143},{.331,.209,.309},rx(.227),14,7,.854,false);
        for(int j=-1;j<=1;j++){
            V p{j*.194,.139,.061};
            digits[k][j+1]=b.joint("Finger"+suffix(s)+std::to_string(j+1),paw,{});
            b.orb(0x698fcc,p,{.094,.126,.155},rx(.241),10,7,.865,false);
            b.sweep(deep,{{p+Z*.068,.065},{p+Z*.168-Y*.061,.052},
                {p+Z*.204-Y*.134,0}},8,X,false);
        }
    }
    b.concert=[&b,deck,keys,digits,pipes](vector<Pose>& p,const Beat& beat){
        double t=beat.phase*tau;
        for(double s:sides){
            int k=int(s>0);
            Frame board{{s*1.103,.675,2.609},rx(.146)*ry(-s*.157)};
            p[deck[k]]={board.p,board.q};
            // Roll the two triads in opposite directions and keep each
            // fingertip at the height of its own key, even mid-glissando.
            const double phase=8*t+pi*k;
            const double lift=.017*(1-cos(phase));
            for(int j=0;j<3;j++){
                const double stroke=.057*pow(max(0.,cos(phase+s*(j-1)*.754)),4);
                p[keys[k][j]].p.y=-stroke;
                p[digits[k][j]].p.y=-stroke-lift;
            }
            Frame hand{{0,.219+lift,.137},{}};
            moveArm(b,p,s,board,hand,{0,.389,-.329});
            for(int j=0;j<4;j++){
                p[pipes[k][j]].s.y=.931+.077*sin(8*t+k*pi+j*1.51)+.082*beat.pulse;
            }
        }
    };
}
}
