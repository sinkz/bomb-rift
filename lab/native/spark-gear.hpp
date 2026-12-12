#pragma once
#include "spark.hpp"
namespace forge {
inline void Spark::outfit(){
    const auto jade=enamel(0x37e6bf), blue=enamel(0x1381d4), aqua=enamel(0x72fbff);
    const auto violet=enamel(0xb468ff),ruby=enamel(0xff3351);
    // Pack plate, caps and dials rotate with the spine.
    for(int i=0;i<3;i++){
        const V back{0,.451,-.224};
        joint("Pack"+std::to_string(i),body,back,true);
        place(back,ry(pi),[&]{
            const double w=i==0?.137:i==1?.18:.21;
            block(chestnut,{}, {w,.15,.055},{},.48);
            if(i==2){
                for(double s:{-1.,1.}){
                    const V axis{s*.108,-.043,.08};
                    barrel(ink,axis-Y*.176,axis+Y*.168,.094,.087);
                    barrel(violet,axis-Y*.117,axis+Y*.116,.099,.096,14);
                    for(double k:{-1.,1.}){
                        barrel(copper,axis+Y*(.12*k),axis+Y*(.15*k),.104,.105);
                        barrel(gold,axis+Y*(.149*k),axis+Y*(.166*k),.104,.092);
                    }
                    orb(violet,axis+Y*.163,{.074,.047,.071},{},11,6);
                    block(shine,axis+V{.013,-.006,.096},{.011,.066,.006});
                }
                return;
            }
            const double r=i?.16:.122;
            barrel(ink,{0,0,.036},{0,0,.115},r+.013,r,14);
            barrel(gold,{0,0,.071},{0,0,.114},r+.015,r,12);
            barrel(ink,{0,0,.11},{0,0,.133},r*.812,r*.757,12);
            jewel(i?blue:lit(0xffb13d),{0,0,.132},{r*.71,r*.73,r*.45},{},6);
            if(!i){
                for(double s:{-1.,1.})bolt(leather,{s*.107,0,.111},.013);
                bolt(shine,{-.016,.023,.169},.018);
            }else{
                jewel(aqua,{0,0,.201},{.045,.066,.027});
                for(double s:{-1.,1.}){
                    const V edge{s*.183,0,.066};
                    barrel(ink,edge-Y*.158,edge+Y*.166,.047);
                    barrel(blue,edge-Y*.135,edge+Y*.129,.051,.052);
                    for(double k:{-.11,.11})
                        barrel(gold,edge+Y*k,edge+Y*(k+.03),.057);
                    jewel(aqua,edge+Y*.179,{.051,.054,.065});
                }
            }
        });
        const V center{0,.349,.281};
        joint("Charm"+std::to_string(i),body,center,true);
        place(center,{},[&]{
            if(i==0){
                barrel(gold,-Z*.006,Z*.039,.084,.08,16);
                barrel(ink,Z*.036,Z*.046,.064,.064,16);
                for(int j=0;j<8;j++){
                    const double a=j*pi*.25;
                    block(gold,{cos(a)*.055,sin(a)*.055,.046},{.006,.003,.004},rz(a),.1,6);
                }
                jewel(shine,{.012,.016,.052},{.022,.048,.017},rz(-.53));
                jewel(ruby,{-.012,-.017,.052},{.022,.041,.017},rz(-.53));
                bolt(gold,{0,0,.067},.011);
            }else if(i==1){
                sweep(ruby,{{{-.061,.035,.029},.032},{{-.061,-.033,.029},.032},
                    {{-.04,-.065,.029},.031},{{0,-.077,.029},.03},
                    {{.04,-.065,.029},.031},{{.061,-.033,.029},.032},
                    {{.061,.035,.029},.032}},8,Z,false);
                for(double s:{-1.,1.})block(shine,{s*.061,.045,.029},{.035,.023,.032});
                bolt(gold,{0,.007,.013},.025);
            }else{
                block(gold,{0,0,.017},{.079,.079,.031},rz(pi*.25),.49);
                block(blue,{0,0,.047},{.064,.064,.018},rz(pi*.25));
                jewel(aqua,{0,0,.066},{.041,.077,.03});
                jewel(shine,{-.009,.012,.087},{.013,.028,.013});
            }
        });
        for(const auto& limb:limbs){
            const double s=limb.side;
            const V ankle=rig.joints[limb.shoe].pivot;
            joint("Sole"+std::to_string(i)+suffix(s),limb.shoe,ankle,true);
            place(ankle,{},[&]{
                if(i==0){
                    // A bent strap hugs the toe cap, with a brass outer buckle.
                    sweep(leather,{{{s*.116,-.032,.038},.036,.016},{{s*.122,.059,.056},.032,.018},
                        {{s*.085,.092,.067},.034,.016},{{0,.1,.072},.034,.017},
                        {{-s*.09,.089,.068},.034,.017},{{-s*.113,.026,.068},.034,.015}},8,Z,false);
                    block(gold,{s*.109,.076,.061},{.023,.032,.04},rz(-s*.44),.36);
                    bolt(chestnut,{s*.105,.071,.099},.012);
                }else if(i==1){
                    for(int j=0;j<3;j++){
                        const V mount{s*(.116+j*.009),.028-j*.029,.061};
                        sweep(j==1?jade:glove,{{mount,.029,.04},
                            {mount+V{s*.015,.014,-.104},.024,.047},
                            {mount+V{s*.044,.078-.014*j,-.244+.039*j},.002}},6,X,false);
                    }
                    barrel(gold,{s*.1,.018,.056},{s*.17,.018,.056},.068,.055,10);
                    jewel(jade,{s*.17,.021,.056},{.032,.064,.037},ry(s*pi*.5));
                }else{
                    loft(ink,{},{{-.145,.135,.191,0,.018},{-.132,.146,.212,0,.018},{-.069,.146,.207,0,.024},
                        {-.061,.129,.183,0,.024}},12,.36);
                    orb(gold,{0,-.035,.138},{.138,.093,.091},rx(.236),12,7,.59);
                    block(copper,{0,-.022,.223},{.089,.009,.007},rx(.19));
                    barrel(copper,{0,.043,0},{0,.095,0},.147,.146,12);
                    barrel(gold,{0,.079,0},{0,.11,0},.148,.143,12);
                    bolt(ink,{s*.143,.052,.02},.057,ry(s*pi*.5));
                    jewel(ruby,{s*.17,.052,.02},{.034,.054,.029},ry(s*pi*.5));
                }
            });
        }
    }
}
}
