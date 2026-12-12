#pragma once
#include "music.hpp"
namespace forge {
inline void fulgra(Character& b){
    const Paint steel=metal(0x253550),plate=metal(0x516d80),cu=metal(0xe08647),
        iron=metal(0x10192a),aqua=lit(0x38e8ff),amber=hot(0xff9d13);
    b.bone=b.torso;
    b.loft(steel,{0,0,-.182},{{.887,.426,.688},{1.111,.837,1.144},
        {1.459,1.011,1.266},{1.896,.988,1.144},{2.129,.681,.912}},16,.71,{},false);
    b.loft(cu,{0,0,-.182},{{1.39,1.009,1.256},{1.496,1.069,1.303}},16,.71);
    // Copper pressure cage above the engine.
    b.orb(aqua,{0,2.084,-.28},{.774,.612,.858},{},22,11);
    for(int j=0;j<10;j++){
        Q q=ry(j*tau/10);
        b.sweep(j%2?cu:steel,{{q*Z*.351+V{0,2.651,-.28},.059,.051},
            {q*Z*.657+V{0,2.453,-.28},.089,.071},
            {q*Z*.831+V{0,2.177,-.28},.094,.071},
            {q*Z*.859+V{0,1.933,-.28},.125,.086}},8,q*X,false);
    }
    b.barrel(steel,{0,2.562,-.28},{0,2.711,-.28},.473,.391,12);
    b.barrel(cu,{0,2.694,-.28},{0,2.743,-.28},.326,.274,12);
    b.orb(aqua,{0,2.745,-.28},{.234,.065,.234},{},14,5);
    b.ring(cu,{0,2.057,-.217},.861,.07,frontQ);
    for(double s:sides){
        V mount{s*.791,1.731,-.683};
        b.block(steel,mount+Y*.22,{.32,.376,.388},rz(-s*.114));
        b.block(cu,mount+Y*.542,{.29,.099,.367});
        b.barrel(iron,mount+Y*.472,mount+Y*1.481,.143,.105);
        for(int j=0;j<6;j++){
            double h=.664+j*.127;
            b.rod(j%2?aqua:cu,mount+Y*h,mount+Y*(h+.071),.232-j*.011,.229-j*.011,14);
        }
        b.ball(cu,mount+Y*1.449,.158);
        b.ball(aqua,mount+Y*1.562,.095);
        // Feed each cable through a socket in the side of the housing,
        // clear of the blades over the full sweep of the fan.
        V socket{s*.529,1.646,-1.373};
        b.wire(cu,{mount+V{0,.044,-.231},mount+V{s*.146,.058,-.627},
            {s*.798,1.734,-1.443},{s*.657,1.668,-1.416},socket},.068);
        b.barrel(plate,socket+X*(s*.066),socket-X*(s*.063),.096,.094);
        b.barrel(steel,{s*.377,1.962,.267},{s*.788,1.978,.662},.221,.267);
        b.block(cu,{s*.773,1.903,.78},{.203,.122,.154},rz(s*.294));
        b.bolt(steel,{s*.773,1.903,.931},.117);
    }
    // Offset turbine with swept blades on the underside of the carapace.
    b.rod(iron,{0,1.583,-1.177},{0,1.583,-1.495},.564,.506,16);
    b.ring(cu,{0,1.583,-1.491},.457,.054);
    int rotor=b.joint("Rotor",b.torso,{0,1.583,-1.491});
    for(int j=0;j<8;j++){
        Q q=rz(tau*j/8);V ctr{0,1.583,-1.548};
        b.plate(plate,{ctr+q*V{.012,.101,0},ctr+q*V{.161,.156,0},
            ctr+q*V{.212,.326,0},ctr+q*V{.073,.383,0}},.036,.133,-Z);
    }
    b.orb(aqua,{0,1.583,-1.566},{.156,.156,.068});
    b.accents.push_back([=](auto& p,const Motion& m){
        p[rotor].q=rz(m.t*(m.mode==Mode::Solo?9:2));
    });
    int arc=b.joint("Arc",b.torso,{0,3.283,-.683});
    for(int j=-1;j<2;j+=2){
        double y=3.287+j*.013;
        b.wire(aqua,{{-.791,y,-.683},{-.637,y+.152*j,-.682},{-.35,y-.069*j,-.68},
            {-.147,y+.068*j,-.691},{.005,y-.111*j,-.683},{.298,y+.083*j,-.686},
            {.502,y-.03*j,-.684},{.728,y+.051*j,-.683},{.791,y,-.683}},.019,6);
    }
    b.accents.push_back([=](auto& p,const Motion& m){
        p[arc].s.y=.64+.381*cos(7*m.t)+.77*m.push;
        p[arc].q=rx(.497*sin(m.t*5));
    });
    b.bone=b.head;
    V o{0,1.581,.928};
    b.orb(steel,o-Z*.197,{.731,.694,.552},{},16,9,.76,false);
    b.barrel(iron,o,o+Z*.39,.627,.541,16);
    for(int k=0;k<3;k++)b.ring(k==1?plate:cu,o+Z*(.226+.145*k),.546-.063*k,.053,{},1,20,8);
    b.rod(iron,o+Z*.33,o+Z*.512,.438,.397,20);
    b.ring(amber,o+Z*.53,.278,.04);
    b.orb(amber,o+Z*.521,{.241,.241,.099},{},16,8);
    b.rod(iron,o+Z*.583,o+Z*.634,.136,.126);
    b.jewel(amber,o+Z*.646,{.068,.114,.031});
    for(int i=0;i<12;i++){
        Q q=rz(i*tau/12);
        b.bolt(i%3?plate:gold,o+Z*.452+q*Y*.493,.044);
    }
    for(double s:sides){
        b.hinge("Mandible"+suffix(s),b.head,o+V{s*.272,-.39,.022},Z,-s*.38);
        b.sweep(cu,{{o+V{s*.27,-.39,.034},.151},{o+V{s*.39,-.606,.367},.131},
            {o+V{s*.308,-.797,.48},.079},{o+V{s*.098,-.927,.468},0}},8,X,false);
        b.bone=b.head;
        b.plate(plate,{o+V{s*.036,.448,.387},o+V{s*.106,.636,.252},
            o+V{s*.519,.671,.109},o+V{s*.672,.461,.19},o+V{s*.458,.303,.367}},.189);
        b.wire(aqua,{o+V{s*.144,.494,.414},o+V{s*.327,.474,.398},o+V{s*.47,.402,.367}},.025);
        for(int j=0;j<3;j++){
            double k=1-j;
            V a{s*.776,1.592,.676*k-.143},m{s*(2.091-.445*abs(k)),1.673+.127*(j%2),1.561*k-.133},
                f{s*(2.326-.442*abs(k)),.182,1.893*k-.158};
            auto leg=b.leg(s,j,a,m,f); V outward=V{s,0,.588*k}.unit();
            b.bone=leg.upper;
            b.barrel(iron,a,m,.144);
            b.barrel(plate,lerp(a,m,.115),lerp(a,m,.746),.215,.154);
            b.barrel(cu,lerp(a,m,.461),lerp(a,m,.62),.224,.203,8);
            b.rod(aqua,a-Y*.105,m-Y*.093,.041);
            b.bone=leg.lower;
            b.orb(cu,m,{.235,.241,.237},{},10,6,.69,false);
            b.barrel(iron,m,m+outward*.253,.163,.14);
            b.rod(aqua,m+outward*.249,m+outward*.275,.082);
            b.barrel(iron,m,f,.132,.065);
            b.barrel(steel,lerp(m,f,.157),lerp(m,f,.683),.179,.107,8);
            for(double j:{.189,.612,.821})b.barrel(cu,lerp(m,f,j),lerp(m,f,j+.067),.196-j*.092);
            b.rod(cu,lerp(m,f,.216)+outward*.147,lerp(m,f,.618)+outward*.131,.041);
            b.bone=leg.foot;
            b.ball(steel,f,.14);
            b.rod(bronze,f,f+outward*.122-Y*.154,.13,.036,8,false);
        }
    }
}
inline void decks(Character& b){
    Paint steel=metal(0x273348),cu=metal(0xeb824d),flash=lit(0x5eeeff),red=enamel(0xe9306a);
    array<int,2> deck{},disc{};
    const double half=1.161;
    for(double s:sides){
        int k=int(s>0);
        deck[k]=b.joint("Console"+suffix(s),b.stage,{});
        b.block(steel,{},{.789,.126,.776},{},.343);
        b.block(cu,Y*.067,{.774,.038,.779});
        b.block(black,Y*.12,{.769,.034,.749});
        b.ring(flash,Y*.163,.58,.016,frontQ,1,32,6);
        for(int j=0;j<8;j++){
            double x=(j-3.5)*.153;
            b.block(j%3?cu:flash,{x,.162,.652},{.061,.033,.059});
            b.block(j%2?flash:red,{x,-.018,.782},{.057,.029,.007});
        }
        b.barrel(cu,{s*.616,.156,-.478},{s*.616,.281,-.478},.08);
        b.wire(cu,{{s*.616,.248,-.478},{s*.587,.294,.043},{s*.45,.248,.187}},.027);
        b.block(red,{s*.438,.246,.193},{.066,.035,.045});
        disc[k]=b.joint("Vinyl"+suffix(s),deck[k],{});
        b.rod(black,Y*.16,Y*.202,.556,-1,36);
        b.rod(red,Y*.203,Y*.211,.221,-1,25);
        b.rod(gold,Y*.21,Y*.247,.063);
        for(double radius:{.231,.33,.437,.537})b.ring(steel,Y*.2,radius,.004,frontQ,1,32,5);
        for(int j=0;j<4;j++){
            Q q=ry(j*pi/2);
            b.block(flash,Y*.204+q*Z*.519,{.025,.005,.024},q);
            b.jewel(0xffdd56,Y*.21+q*Z*.151,{.021,.051,.014},q*frontQ);
        }
        hands(b,deck[k],s,{1,.72,-.21},.942);
        b.sweep(steel,{{{0,.189,-.147},.128},{{0,.161,0},.152},{{0,.096,.051},.069}},8,X,false);
        b.barrel(cu,{0,.123,0},{0,.159,0},.146);
        for(double j:sides){
            b.wire(cu,{{j*.053,.163,-.072},{j*.111,.098,.014},{j*.065,.039,.054}},.031);
            b.ball(flash,{j*.064,.037,.054},.032);
        }
    }
    const int mixer=b.joint("Faders",b.stage,{0,.676,2.43});
    V c{0,.676,2.43};
    b.place(c,rx(.19),[&]{
        b.block(steel,{},{.382,.106,.756});
        for(int j=-1;j<=1;j++){
            double x=j*.185;
            b.block(black,{x,.125,.21},{.035,.018,.311});
            b.block(flash,{x,.156,.192+j*.168},{.073,.021,.063});
            for(int k=0;k<3;k++)b.barrel(k==1?red:cu,{x,.125,-.553+.161*k},{x,.202,-.553+.161*k},.058);
        }
    });
    b.concert=[&b,deck,disc,mixer,half](vector<Pose>& p,const Beat& beat){
        double t=beat.phase*tau;
        p[mixer].s.y=1+.067*beat.pulse;
        for(double s:sides){
            int i=int(s>0);
            Frame table{{s*half,.676,2.43},rx(.19)};
            p[deck[i]]={table.p,table.q};
            double a=.578*sin(t*12+s);
            p[disc[i]].q=ry(s*t*7+a);
            Frame palm{{-s*.322*cos(a),.202,.322*sin(a)},ry(s*a)};
            moveArm(b,p,s,table,palm,{0,.187,-.164});
        }
    };
}
}
