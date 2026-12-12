#pragma once
#include "music.hpp"
namespace forge {
inline void bells(Character& b){
    array<int,2> chime{},tongue{};
    for(double s:sides){
        int i=int(s>0);
        int h=chime[i]=b.joint("Bell"+suffix(s),b.stage,{});
        auto violet=enamel(0x70448b);
        // The bell has a returned lip and an inner flared wall.
        b.loft(gold,{},{{-.253,.156},{-.302,.257},{-.417,.343},{-.685,.377},{-.841,.478},
            {-.897,.564},{-.965,.589},{-1.034,.542},{-1.017,.482},{-.948,.454},
            {-.713,.296},{-.376,.254},{-.339,.131}},24,1,{},true,false);
        b.barrel(bronze,{0,-.306,0},{0,-.221,0},.188,.151);
        b.rod(violet,{0,-.222,0},{0,.238,0},.072);
        b.barrel(gold,{0,.213,0},{0,.285,0},.116,.106);
        b.jewel(lit(0xce8fff),Y*.32,{.083,.114,.083});
        for(double y:{-.846,-.96,-.402})b.ring(rim,Y*y,y==-.846?.486:y==-.96?.58:.339,.026,frontQ);
        b.loft(violet,{},{{-.825,.471},{-.718,.413},{-.569,.38},{-.508,.373}},24);
        for(int j=0;j<10;j++){
            Q q=ry(j*tau/10);
            V p=q*Z*.406-Y*.649;
            b.jewel(gold,p,{.106,.159,.047},q*rx(.213));
            b.jewel(j%2?lit(0xe178ff):rim,p+q*Z*.039,{.054,.107,.044},q*rx(.213));
        }
        tongue[i]=b.joint("Clapper"+suffix(s),h,-Y*.31);
        b.rod(bronze,-Y*.31,-Y*.996,.033);
        b.jewel(lit(0xd465ff),-Y*.992,{.125,.191,.125},ry(pi*.25),6);
        hands(b,h,s,{1,-.672,-.53},.893);
        b.orb(0x624487,{s*.056,0,-.226},{.218,.217,.143},{},12,8,.73);
        for(int j=-1;j<=1;j++){
            double y=.12*j;
            b.sweep(violet,{{{s*.122,y,-.17},.065},{{s*.163,y,-.02},.072},
                {{s*.113,y,.119},.064},{{s*.004,y,.143},.067},{{-s*.073,y,.121},.062}},9,Y);
            b.block(0x936db4,{s*.102,y,.139},{.052,.046,.038},ry(s*.43));
        }
        b.wire(0x8469ac,{{-s*.061,.086,-.234},{-s*.134,.143,-.086},{-s*.137,.111,.078}},.062);
        b.jewel(gold,{s*.042,0,-.355},{.124,.165,.047});
    }
    b.concert=[&b,chime,tongue](vector<Pose>& p,const Beat& beat){
        for(double s:sides){
            const int i=int(s>0);
            const double phase=beat.beat*pi+i*pi,stroke=pow(max(0.,cos(phase)),2);
            Frame grip{{s*(1.37+.112*stroke),1.83-.242*stroke+.051*sin(phase),1.303+.19*stroke},
                       rz(s*(.097+.123*stroke))*rx(-.08-.841*stroke)};
            p[chime[i]]={grip.p,grip.q};
            p[tongue[i]].q=rx(.423*sin(phase-.617))*rz(s*.119);
            moveArm(b,p,s,grip,{},V{s*.105,.006,-.364});
        }
    };
}

inline void guitar(Character& b){
    const Paint lava=lit(0xff4316),yellow=hot(0xffd549),red=enamel(0xb71828),
        blacksteel=metal(0x241729),brass=metal(0xd37029);
    const int instrument=b.joint("Phoenix",b.stage,{});
    b.orb(blacksteel,{-.205,0,0},{.769,.49,.123},rz(-.078),16,7,.74);
    for(double s:sides){
        auto wing=[&](double z,V move,double scale,Paint c){
            vector<V> path{{-1.717,.982*s,0},{-.457,.58*s,0},{.148,.361*s,0},{.303,.119*s,0},
                {-.261,.056*s,0},{-.886,.163*s,0}};
            for(auto& p:path)p=(p+V{.44,-.313*s,0})*scale+V{-.44,.313*s,z}+move;
            b.plate(c,path,c.rgb==blacksteel.rgb?.243:.043,.088);
        };
        wing(.07,{},1.12,blacksteel);wing(.096,{},1.027,gold);wing(.121,{},.915,red);
        b.plate(lava,{{-1.449,s*.788,.156},{-.591,s*.438,.159},{-.961,s*.421,.157}},.045);
        b.plate(gold,{{-.851,s*.474,.17},{-.261,s*.364,.17},{-.586,s*.287,.17}},.051);
        b.plate(blacksteel,{{.128,s*.071,.103},{.073,s*.396,.103},{.755,s*.553,.099},{.493,s*.108,.108}},.224);
        b.plate(red,{{.143,s*.141,.14},{.134,s*.343,.139},{.65,s*.483,.139},{.398,s*.172,.143}},.059);
        b.wire(brass,{{-1.477,s*.838,-.176},{-.73,s*.448,-.176},{-.279,s*.344,-.176}},.025);
    }
    b.ring(gold,{-.34,0,.141},.347,.045);
    b.rod(blacksteel,{-.34,0,.089},{-.34,0,.171},.308);
    b.ring(lava,{-.34,0,.186},.247,.021);
    b.ring(gold,{-.34,0,-.165},.321,.033);
    for(int j=0;j<8;j++){
        Q q=rz(j*tau/8);
        b.jewel(lava,V{-.34,0,-.188}+q*Y*.212,{.056,.096,.024},q*ry(pi));
    }
    b.rod(blacksteel,{-.34,0,-.181},{-.34,0,-.09},.31);
    b.jewel(yellow,{-.34,0,.175},{.204,.192,.037});
    b.block(brass,{-.736,0,.155},{.055,.172,.048});
    b.block(blacksteel,{1.48,0,.042},{1.294,.148,.093});
    b.block(gold,{1.513,0,.135},{1.286,.132,.027});
    b.block(blacksteel,{1.513,0,.161},{1.282,.117,.022});
    for(int j=0;j<18;j++){
        double x=.455+.105*j+.00175*j*j;
        b.block(brass,{x,0,.188},{.012,.12,.011});
        if(j%4==2)b.jewel(yellow,{x-.063,0,.195},{.035,.062,.014});
    }
    for(int j=-1;j<=1;j+=2){
        b.block(blacksteel,{.057+j*.104,0,.146},{.067,.163,.05});
        for(int k=-2;k<=2;k++)b.rod(rim,{.065+j*.104,k*.056,.196},{.065+j*.104,k*.056,.21},.016,-1,7);
    }
    for(int j=-2;j<=3;j++){
        double y=(j-.5)*.036;
        b.rod(j%2?ivory:0xffc25b,{-.772,y,.228},{2.867,y,.228},.008,-1,7);
    }
    b.plate(gold,{{2.641,.14,.161},{2.896,.307,.171},{3.567,.231,.106},
        {3.176,-.16,.154},{2.721,-.151,.153}},.253);
    b.plate(red,{{2.732,.13,.182},{2.937,.239,.211},{3.453,.208,.164},
        {3.084,-.116,.191},{2.714,-.116,.18}},.044);
    b.jewel(yellow,{3.021,.069,.203},{.237,.086,.072},rz(.232));
    for(int j=0;j<3;j++){
        for(double s:sides){
            V p{2.842+j*.137,s>0?.257:-.149,.049};
            b.barrel(brass,p,p+Y*(s*.081),.054,.042);
        }
        b.bolt(gold,{-.502+j*.143,-.377,.153},.049);
    }
    // The pick is pinched between the index and thumb, with its narrow
    // point riding the strings. The other hand closes from under the neck.
    hands(b,instrument,-1,{.552,1,-.199},1.25);
    b.orb(blacksteel,{-.219,.207,.557},{.186,.208,.154},rz(-.32),12,8,.78);
    for(int j=0;j<3;j++){
        V p{-.291+j*.116,.095+.041*j,.558};
        b.block(b.spec.base,p,{.061,.119,.093},rx(.354),.47);
        b.bolt(brass,p+Z*.098,.033);
    }
    b.sweep(blacksteel,{{{-.169,.193,.52},.079},{{-.046,.165,.493},.082},{{.009,.064,.42},.071}});
    b.wire(brass,{{-.196,.118,.447},{-.188,.046,.373},{-.096,-.024,.386}},.059);
    b.plate(gold,{{-.16,-.103,.418},{-.192,.079,.418},{-.079,.126,.393},
        {.133,.019,.259},{.133,-.021,.259}},.021,.047);
    b.rod(gold,{.13,-.021,.245},{.13,.021,.245},.006);
    b.plate(blacksteel,{{-.128,-.045,.434},{-.132,.081,.423},{.091,.004,.289}},.017);
    b.plate(yellow,{{-.081,.041,.415},{-.078,.005,.411},{.046,.012,.323}},.013);
    hands(b,instrument,1,{1.025,-1,-.244},.881);
    b.orb(blacksteel,{.039,-.074,-.197},{.242,.174,.143},rz(-.25),14,8,.789);
    for(int j=-1;j<=1;j++){
        double x=j*.147;
        b.sweep(blacksteel,{{{x,-.117,-.183},.072},{{x,-.254,-.054},.069},{{x,-.26,.159},.067},
            {{x,-.206,.315},.065},{{x,-.054,.318},.065},{{x-.012,.057-j*.052,.302},.063}},10,X);
        b.ball(b.spec.base,{x-.012,.057-j*.052,.302},.063);
        b.block(b.spec.base,{x,-.113,.362},{.063,.07,.033},rz(.095),.28);
        b.jewel(brass,{x,-.117,.394},{.042,.045,.016});
    }
    b.sweep(blacksteel,{{{.144,-.029,-.207},.089},{{.178,.182,-.158},.078},
        {{.132,.259,-.032},.057},{{.064,.259,.066},.069},{{.037,.235,.145},.067}});
    array<int,2> speakers{};
    for(double s:sides){
        V o{s*1.977,1.904,-1.221};
        speakers[int(s>0)]=b.joint("Amp"+suffix(s),b.stage,o);
        b.place(o,ry(-s*.166)*rz(-s*.168),[&]{
            b.block(blacksteel,{},{.557,.93,.263},{},.26);
            b.block(brass,Z*.261,{.542,.894,.017});
            b.block(blacksteel,Z*.299,{.493,.856,.023});
            for(auto [h,r]:array{std::pair{-.302,.411},std::pair{.469,.283}}){
                V p{0,h,.344};
                b.ring(gold,p,r,.035);b.ring(lava,p,r*.71,.023);
                b.orb(brass,p,{r*.501,r*.501,.064});
                b.jewel(yellow,p+Z*.067,{r*.32,r*.374,.043});
            }
            for(int j=-3;j<=3;j++)b.block(brass,{0,.177*j,-.273},{.338,.043,.021});
            for(double t:sides){
                b.rod(gold,{t*.36,.884,0},{t*.544,1.291,0},.144,0,8,false);
                b.block(red,{t*.534,0,.134},{.029,.817,.09});
            }
        });
    }
    b.concert=[&b,instrument,speakers](vector<Pose>& p,const Beat& beat){
        double t=beat.phase*tau,stroke=beat.stroke;
        Frame body{{-.636,1.894+.038*sin(8*t),1.421},rz(.322+.055*sin(4*t)+.033*beat.attack)*rx(-.041)};
        p[instrument]={body.p,body.q};
        // Guide the elbow above the swept top horn while the pick strums.
        const V guide=body.at({-.697+.059*sin(t*8),1.165+.052*stroke,.297});
        moveArm(b,p,-1,body,{{-.071+.039*sin(8*t),.091*stroke,0},{}},{-.255,.296,.597},guide);
        moveArm(b,p,1,body,{{1.776+.246*sin(t*3)+.072*sin(t*8),0,0},{}},{.092,-.055,-.322});
        for(int k:speakers){
            p[k].s=one*(1+.048*beat.pulse);
            p[k].p.y+=.209*beat.pulse;
        }
    };
}
}
