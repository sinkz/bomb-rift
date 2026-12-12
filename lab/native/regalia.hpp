#pragma once
#include "wardens.hpp"
namespace forge {
inline void Warden::regalia(){
    bone=head;
    if(id==3){
        loft(dark,{0,2.125,.051},{{-.166,.614,.594},{.011,.657,.634},{.231,.429,.401}},13,.664);
        // Three rings open in succession from the central bud.
        for(int j=0;j<2;j++){
            const int ring=joint("Bloom"+std::to_string(j),head,{0,2.168,.014});
            const int n=j?7:11;
            for(int k=0;k<n;k++){
                const double a=k*tau/n+j*.271;
                place({0,2.166,.014},ry(a),[&]{
                    if(!j){
                        sweep(k%2?plate:Paint(0x559025),{{{0,.03,.11},.082,.044},{{0,.14,.404},.203,.097},
                            {{0,.096,.727},.147,.073},{{.073,-.091,.887},.004}},8,X,false);
                        wire(0xe3ff8d,{{0,.219,.384},{0,.184,.611},{.066,-.039,.829}},.014,5);
                    }else{
                        sweep(k%2?Paint(0xf13263):Paint(0xbb154c),
                            {{{0,.052,.057},.076,.081},{{0,.192,.279},.272,.11},{{0,.397,.493},.241,.146},
                             {{0,.404,.669},.127,.088},{{.056,.30,.811},.006}},9,X,true);
                        sweep(0xff7974,{{{0,.214,.133},.054,.037},{{0,.438,.278},.072,.047},
                            {{.015,.546,.464},.029,.023}},6,X);
                    }
                });
            }
            details.push_back([j,ring](auto& p,const Cue& m){
                const double open=.025*sin(2*m.t+.63*j)+.187*m.raise+.14*m.burst-.122*m.slam;
                p[ring].q=ry((j?.73:-.41)*(m.raise-m.slam)+.063*sin(m.t));
                p[ring].s={1.+open,1.-open,1.+open};
            });
        }
        bone=head;
        orb(0xd01349,{0,2.415,.011},{.361,.392,.381},{},12,8,.76);
        ring(0xff7e45,{0,2.668,.011},.26,.056,rx(pi/2),1.,15,5);
        ball(eyes,{0,2.738,.013},.173);
        for(int k=0;k<6;k++){
            auto q=ry(k*pi/3);
            jewel(glow,q*V{0,2.735,.207},{.068,.113,.056},q);
        }
    }
    if(id==4){
        loft(plate,{0,2.086,.027},{{-.132,.556,.56},{.044,.592,.572},{.224,.457,.459},{.299,.273,.281}},16,.793);
        for(double s:{-1.,1.}){
            block(base,{s*.215,2.234,.028},{.073,.145,.364},rz(-s*.116));
            for(int i=0;i<3;i++)block(glow,{s*.211,2.386,.231*i-.188},{.053,.023,.05},rz(-s*.113));
        }
        barrel(dark,{0,2.042,.49},{0,2.042,.657},.16);
        ring(edge,{0,2.042,.649},.134,.027,{},1.,16,6);
        jewel(glow,{0,2.042,.66},{.074,.11,.079});
    }
    if(id==5){
        loft(plate,{0,2.083,.037},{{-.079,.592,.527},{.023,.636,.618},{.207,.537,.46},{.286,.36,.336}},
            11,.74,{},false);
        for(int k=-3;k<=3;k++){
            const double t=k*.5,h=.947-.116*abs(k);
            const int icicle=joint("Crown"+std::to_string(k+3),head,{.544*sin(t),2.142,.342*cos(t)});
            place({.544*sin(t),2.142,.342*cos(t)},ry(t)*rx(.258-.123*abs(k)),[&]{
                sweep(k%2?Paint(0xbfeaff):plate,{{{0,-.101,-.079},.182,.141},{{0,h*.337,-.076},.205,.199},
                    {{0,h*.708,.026},.131,.128},{{0,h,.135},.002,.004}},5,X,false);
                jewel(k%2?glow:edge,{0,h*.464,.138},{.079,h*.264,.043},rx(.173));
            });
            details.push_back([icicle,k](auto& p,const Cue& m){
                p[icicle].q=rz(-k*.073*m.raise);
                p[icicle].s.y=1+.029*sin(m.t*2+k)+.232*m.raise-.15*m.slam+.14*m.burst;
            });
        }
        bone=head;
        jewel(edge,{0,2.111,.62},{.187,.217,.083});
        jewel(glow,{0,2.121,.678},{.107,.152,.096});
        bone=torso;
        for(int i=0;i<11;i++){
            const double a=i*tau/11;
            const V pos{.51*cos(a),1.524,.474*sin(a)};
            orb(i%3?edge:Paint(0xcdeafe),pos,{.186,.136,.194},ry(pi*.5-a),8,5,.756,false);
        }
    }
    bone=torso;
    if(id==0){
        for(double s:{-1.,1.}) for(int k=0;k<5;k++){
            const double u=k/4.;
            ring(bronze,{s*(.59-.402*u),1.492-.335*u+.014*sin(pi*u),.294+.309*u},
                .06,.018,ry(k%2?.91:-.381)*rz(-s*.783),1.26,10,5);
        }
    }
    if(id==1 || id==4){
        const bool coil=id==4;
        for(double s:{-1.,1.}){
            const string tag=suffix(s);
            const double h=coil?1.164:.966;
            const V seat{.719*s,1.564,-.393};
            bone=torso;
            barrel(dark,seat-Y*.491-X*(s*.314),seat,.192,.235);
            place(seat,rz(-s*.091),[&]{
                barrel(base,{},Y*h,.153,.178,10);
                for(int i=0;i<(coil?6:4);i++){
                    const double y=.097+i*(coil?.174:.181);
                    barrel(coil?(i%2?glow:plate):dark,Y*y,Y*(y+.122),.208,.224);
                    if(!coil)barrel(edge,Y*(y+.108),Y*(y+.136),.222,.216);
                }
                if(coil){
                    ball(plate,Y*(h-.016),.221,12);
                    ball(glow,Y*(h+.064),.162);
                    ring(rim,Y*h,.231,.023,rx(pi/2));
                }else{
                    loft(base,{},{{.721,.194},{.792,.264},{.937,.258},{.981,.218}},12);
                    barrel(black,Y*.906,Y*.992,.175);
                    ring(edge,Y*.971,.232,.039,rx(pi/2),1.,16,6);
                    const int flame=joint("Boiler"+tag,torso,Y*.968);
                    sweep(glow,{{{0,.984,0},.139},{{-.037,1.097,.015},.153},
                        {{.069*s,1.219,-.018},.095},{{-.079*s,1.442,-.13},.003}},8,X,false);
                    sweep(eyes,{{{0,.981,.046},.099},{{.035,1.095,.104},.069},
                        {{.005,1.253,.077},.006}},6,X,false);
                    details.push_back([flame,s](auto& p,const Cue& m){
                        p[flame].s.y=.716+.23*sin(4*m.t+s)+.827*m.raise+.62*m.slam;
                        p[flame].q=rx(-.31*m.walk-.58*m.slam)*rz(s*.17*sin(3*m.t));
                    });
                }
            });
        }
        if(coil){
            const int spark=joint("Arc",torso,{0,2.771,-.392});
            vector<V> bolts;
            for(int i=-4;i<=4;i++)bolts.push_back({.199*i,2.794+.207*(1.-abs(i/4.))+(i%2?.097:-.033),-.382});
            wire(glow,bolts,.034,6);
            for(V point:bolts)ball(eyes,point,.036,7);
            details.push_back([spark](auto& p,const Cue& m){
                p[spark].s.y=.764+.236*sin(4*m.t)+.39*m.raise;
                p[spark].q=rx(.453*sin(3*m.t));
            });
        }
    }else if(id==2){
        for(double s:{-1.,1.}){
            // A pair of long split fins fans open, trailed by the two ribbons.
            const V stem={s*.31,1.615,-.311};
            const int fin=joint("Fins"+suffix(s),torso,stem);
            for(int i=0;i<3;i++){
                V mid=stem+V{s*(.521-i*.096),.163+i*.24,-.173};
                V tip=stem+V{s*(1.144-i*.211),.371+i*.311,-.36};
                sweep(i%2?plate:enamel(0x2a959a),{{stem,.075,.068},{mid,.163,.088},
                    {lerp(mid,tip,.54)+Y*.139,.123,.071},{tip,.005}},7,Y,false);
                wire(glow,{stem,mid+Z*.102,lerp(mid,tip,.54)+Y*.139+Z*.083,tip},.017,6);
            }
            details.push_back([s,fin](auto& p,const Cue& m){
                p[fin].q=ry(s*(.165*sin(m.t)+.297*m.walk-.231*m.slam))*rz(s*(.143*sin(m.t)+.16*m.raise));
            });
            const V o={s*.311,1.562,-.336};
            const int tail=joint("Tide"+suffix(s),torso,o);
            sweep(plate,{{o,.159,.051},{{s*.496,1.06,-.494},.198,.036},
              {{s*.39,.619,-.673},.146,.033},{{s*.55,.408,-.97},.076,.022},
              {{s*.636,.492,-1.261},.009}},8,X);
            jewel(edge,{s*.553,.416,-.975},{.077,.129,.037},rx(.842));
            details.push_back([tail,s](auto& p,const Cue& m){
                p[tail].q=rx(.083*sin(2*m.t+s)+.163*m.walk-.28*m.slam)*rz(.073*sin(m.t+s)+s*.074*m.raise);
            });
        }
    }
}
}
