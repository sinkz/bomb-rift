#pragma once
#include "music.hpp"
namespace forge {
inline void briarok(Character& b){
    const Paint trunk=0x703824,root=0x432525,willow=0xa46236,leaf=0x5ba83e,
        moss=0xa8ce35,darkleaf=0x164c33,bud=enamel(0xe33645),dahlia=enamel(0xcf1543),
        coral=enamel(0xff6552),germ=hot(0xbafc36);
    b.bone=b.torso;
    b.orb(root,{0,1.391,-.207},{1.126,1.068,1.343},{},18,10,.762,false);
    for(int j=0;j<18;j++){
        double a=j*tau/18;
        auto pt=[=](double y,double radius,double turn){return V{radius*sin(a+turn),y,-.237+radius*cos(a+turn)*1.22};};
        b.sweep(j%2?trunk:0x5d382b,{{pt(.366,.459,-.07),.112},{pt(.813,.947,.091),.175},
            {pt(1.354,1.072,-.163),.181},{pt(1.877,1.011,-.215),.143},{pt(2.411,.54,-.5),.107}},9,Y,false);
        b.wire(j%3?willow:leaf,{pt(.662,.999,.039),pt(.95,1.095,.061),
            pt(1.364,1.199,-.15),pt(1.828,1.089,-.23),pt(2.327,.731,-.448)},.031,7);
        for(int k=0;k<2;k++){
            double u=a+.343*k;
            V stem{.885*sin(u),1.93+.371*k,-.282+1.038*cos(u)};
            V tip=stem+V{sin(u)*(.38+.15*k),.517-k*.092,cos(u)*.369};
            b.sweep((j+k)%2?leaf:darkleaf,{{stem,.058,.043},{lerp(stem,tip,.39)+Y*.074,.242,.119},
                {lerp(stem,tip,.71)+Y*.092,.161,.057},{tip,.002,.007}},8,{cos(u),0,-sin(u)},false);
        }
    }
    for(double s:sides){
        for(int j=0;j<2;j++){
            b.floatTrim("Bramble"+suffix(s)+std::to_string(j),b.torso,{s*.777,1.884,-.232},s,s+j*1.74,{.073,.1,.061});
            V a{s*.779,1.861,-.329},d{s*(1.287-j*.194),2.599,-.312-j*.662},
                m{s*(1.172-j*.377),3.097,-.492-j*.591},end{s*(.91-j*.438),3.312-j*.385,-.356-j*.814};
            b.sweep(darkleaf,{{a,.173},{d,.146},{m,.073},{end,.044}},11);
            b.sweep(moss,{{d,.058},{d+V{s*.327,.247,.055},.102},{d+V{s*.491,.442,.065},0}},8,Z,false);
            b.sweep(willow,{{m,.051},{m+V{s*.21,.119,.033},.037},{m+V{s*.21,.309,.042},0}},7);
            b.orb(bud,end,{.202,.233,.201},rz(-s*.211),11,7,.869);
            b.jewel(germ,end+Z*.181,{.079,.114,.057},rz(-s*.333));
            for(int k=0;k<5;k++){
                double angle=k*tau/5;
                V u{sin(angle),0,cos(angle)};
                b.sweep(k%2?moss:leaf,{{end-Y*.21,.055},{end+u*.18-Y*.099,.069},
                    {end+Y*.129+u*.244,.001}},8,Y,false);
            }
        }
        b.bone=b.torso;
        b.sweep(willow,{{{s*.799,1.152,-.814},.154},{{s*.58,.891,-1.398},.115},
            {{s*.302,.722,-1.273},.061},{{s*.268,.492,-1.165},.004}},9);
    }
    b.bone=b.head;
    V o{0,1.646,1.067};
    b.orb(darkleaf,o-Z*.264,{.9,.87,.503},{},18,9);
    b.rod(0x260e20,o-Z*.172,o+Z*.243,.64,.612,24);
    b.ring(0x6e1d24,o+Z*.252,.582,.127,{},1,26,9);
    b.ring(0xff8529,o+Z*.292,.519,.052);
    b.ring(0x4b1732,o+Z*.263,.305,.041);
    // The inner bud opens as the outer petals lean back.
    for(int j=0;j<14;j++){
        Q r=rz(j*tau/14);
        V axis=r*X,ray=r*Y;
        b.hinge("Corolla"+std::to_string(j),b.head,o+ray*.573,axis,-.24,j*.94);
        double h=1.248+.137*sin(j*4.23);
        auto at=[&](double v,double z,double spin=0.){return o+ray*v+Z*z+axis*spin;};
        b.sweep(j%2?dahlia:bud,{{at(.452,.022),.095,.072},{at(.738,.143),.246,.153},
            {at(.938,.163,.049),.189,.123},{at(1.12,.061,.087),.122,.077},
            {at(h,-.163,.185),0,.012}},10,axis,false);
        b.wire(coral,{at(.612,.227),at(.771,.288),at(.937,.285,.044),at(1.079,.159,.072)},.021,7);
        b.sweep(j%2?coral:0xf1362e,{{at(.473,.155),.076,.104},{at(.76,.272,-.073),.136,.085},
            {at(.941,.347,-.114),.064,.074},{at(1.067,.266,-.155),.002,.007}},8,axis,false);
        b.jewel(lit(0xff7648),at(.678,.369,-.053),{.069,.117,.037},r);
        b.hinge("Maw"+std::to_string(j),b.head,at(.563,.313),axis,.49,j*.911);
        b.sweep(enamel(0xffc35f),{{at(.583,.307),.087},{at(.518,.398),.083},
            {at(j%2?.394:.335,.421,.03),.044},{at(j%2?.34:.271,.37,.061),.001}},8,axis,false);
    }
    b.bone=b.head;
    b.orb(germ,o+Z*.268,{.161,.116,.034});
    b.jewel(0x301021,o+Z*.31,{.034,.119,.021});
    for(double s:sides)for(int k=0;k<2;k++){
        double z=k?-1.:1.;
        V a{s*.889,1.49,z*.56-.12},m{s*1.382,.967,z*.969-.119},f{s*1.416,.303,z*1.393-.102};
        Leg leg=b.leg(s,k,a,m,f);
        b.bone=leg.upper;
        b.ball(trunk,a,.365);
        b.barrel(root,a,m,.34,.275,9);
        b.bone=leg.lower;
        b.orb(trunk,m,{.369,.336,.38},{},11,7,.839,false);
        b.barrel(root,m,f,.315,.291,9);
        for(int j=0;j<6;j++){
            V d{sin(j*tau/6),0,cos(j*tau/6)};
            b.sweep(j%2?trunk:willow,{{m+d*.24,.109},{lerp(m,f,.385)+d*.316,.084},
                {f+d*.271,.074}},8);
            V stem=m+d*.196;
            b.sweep(j%2?moss:leaf,{{stem,.108,.117},{stem+d*.192+Y*.144,.163,.096},
                {stem+d*.294+Y*.432,.002,.011}},8,{-d.z,0,d.x},false);
        }
        b.ring(darkleaf,lerp(m,f,.688),.347,.066,aim(Z,m-f),1,14,7);
        b.bone=leg.foot;
        b.orb(trunk,f-Y*.057,{.416,.236,.393},{},13,7,.732,false);
        for(int j=-1;j<=1;j++){
            V q=f+V{j*.247,-.113,.251-.042*abs(j)};
            b.ball(root,q,.153);
            b.sweep(enamel(0xffefa1),{{q,.107},{q+Z*.174-Y*.036,.079},
                {q+V{.035*j,-.143,.29},0}},8,X,false);
        }
    }
}
inline void drums(Character& b){
    array<int,2> drums{};
    for(double s:sides){
        int drum=drums[int(s>0)]=b.joint("BloomTom"+suffix(s),b.stage,{});
        const Paint leaf=0x68b83e,hide=enamel(0xffdb91),bark=0x642432;
        b.loft(bark,{},{{-.549,.36},{-.489,.481},{-.329,.436},{.042,.52},{.265,.597}},16);
        b.rod(hide,{0,.236,0},{0,.32,0},.584,.589,28);
        for(auto [y,r]:array{std::pair{-.491,.462},std::pair{.254,.58},std::pair{-.221,.454}})
            b.ring(gold,Y*y,r,.05,frontQ,1.,24);
        b.ring(lit(0xef5045),Y*.316,.5,.019,frontQ);
        for(int j=0;j<10;j++){
            Q q=ry(j*tau/10);V e=q*Z;
            b.sweep(j%2?leaf:0x22834b,{{e*.39-Y*.482,.026,.095},
                {e*.478-Y*.275,.157,.086},{e*.536-Y*.059,.119,.073},
                {e*.643+Y*.155,.002,.012}},9,q*X,false);
            b.jewel(hot(0xd4ff6e),e*.578-Y*.191,{.062,.131,.046},q);
            b.bolt(bronze,e*.629+Y*.243,.047,q);
        }
        hands(b,drum,s,{1,.251,-.277},1.417);
        b.orb(0x653730,{0,.227,-.128},{.266,.164,.296},rx(.136),11,6,.79,false);
        for(int j=-1;j<=1;j++){
            V o{.154*j,.179,.079};
            b.orb(0x9e5c32,o,{.083,.123,.158},rx(.206),10,6,.76,false);
            b.sweep(enamel(0xffedb7),{{o+Z*.038,.069},{o+Z*.128-Y*.066,.061},
                {o+Z*.162-Y*.177,.001}},9,X,false);
        }
    }
    b.concert=[&b,drums](vector<Pose>& p,const Beat& beat){
        for(double s:sides){
            double time=beat.beat*pi+(s<0?0:pi);
            double strike=pow(max(0.,cos(time)),4);
            Frame tom{{s*1.301,.762-.032*strike,2.429},rz(-s*.063)*rx(.182)};
            int k=drums[int(s>0)];p[k]={tom.p,tom.q};
            Q swing=rx(.316*(1-strike));
            const V point{0,.002,.241};
            Frame palm{V{0,.32,0}+point-swing*point,swing};
            moveArm(b,p,s,tom,palm,{0,.249,-.248});
        }
    };
}
}
