// 每個動作的模型假設、已查證參考文獻（來自 docs/research/references.md 與 docs/research/machine-data.md）
// 以及與文獻趨勢比對狀態（由 npm run trends:json 產生的 src/trend-status.json 靜態匯入）
import trendStatus from './trend-status.json' with { type: 'json' };

// 所有動作共用的基礎模型假設
export const COMMON_ASSUMPTIONS = [
  '準靜態力學平衡（不含加速度、慣性與爆發力效應）。',
  '雙側動作採左右對稱（計右半身鏡像）；單腿器械為單肢等效近似；分腿站姿分別求前後兩腿，軀幹維持左右對稱（無側屈與軸旋）。',
  '肌肉分配採最小化活化平方和之最佳化估計，不含疲勞、代謝累積與個人神經徵召差異。',
];

// 已查證之參考文獻庫（所有條目均取自 docs/research/references.md 與 docs/research/machine-data.md）
const REFS = {
  cogley2005: { authors: 'Cogley RM et al.', year: 2005, title: 'Comparison of muscle activation using various hand positions during the push-up exercise', venue: 'J Strength Cond Res, 19(3):628–633', url: 'https://pubmed.ncbi.nlm.nih.gov/16095413/', tag: 'PubMed 16095413' },
  suprak2011: { authors: 'Suprak DN, Dawes J, Stephenson MD', year: 2011, title: 'The effect of position on the percentage of body mass supported during traditional and modified push-up variants', venue: 'J Strength Cond Res, 25(2):497–503', url: 'https://pubmed.ncbi.nlm.nih.gov/20179649/', tag: 'PubMed 20179649' },
  suprak2013: { authors: 'Suprak DN et al.', year: 2013, title: 'Scapular Kinematics and Shoulder Elevation in a Traditional Push-Up', venue: 'J Athl Train, 48(6):826–835', url: 'https://pubmed.ncbi.nlm.nih.gov/23952043/', tag: 'PubMed 23952043' },
  dickie2017: { authors: 'Dickie JA et al.', year: 2017, title: 'Electromyographic analysis of muscle activation during pull-up variations', venue: 'J Electromyogr Kinesiol, 32:30–36', url: 'https://pubmed.ncbi.nlm.nih.gov/28011412/', tag: 'PubMed 28011412' },
  mckenzie2022: { authors: 'McKenzie A et al.', year: 2022, title: 'Bench, Bar, and Ring Dips: Do Kinematics and Muscle Activity Differ?', venue: 'Int J Environ Res Public Health, 19(20):13211', url: 'https://doi.org/10.3390/ijerph192013211', tag: 'DOI' },
  escamilla1998: { authors: 'Escamilla RF et al.', year: 1998, title: 'Biomechanics of the knee during closed kinetic chain and open kinetic chain exercises', venue: 'Med Sci Sports Exerc, 30(4):556–569', url: 'https://pubmed.ncbi.nlm.nih.gov/9565938/', tag: 'PubMed 9565938' },
  escamilla2001_sq: { authors: 'Escamilla RF', year: 2001, title: 'Knee biomechanics of the dynamic squat exercise', venue: 'Med Sci Sports Exerc, 33(1):127–141', url: 'https://pubmed.ncbi.nlm.nih.gov/11194098/', tag: 'PubMed 11194098' },
  escamilla2001_stance: { authors: 'Escamilla RF et al.', year: 2001, title: 'A three-dimensional biomechanical analysis of the squat during varying stance widths', venue: 'Med Sci Sports Exerc, 33(6):984–998', url: 'https://pubmed.ncbi.nlm.nih.gov/11404665/', tag: 'PubMed 11404665' },
  escamilla2001_var: { authors: 'Escamilla RF et al.', year: 2001, title: 'Effects of technique variations on knee biomechanics during the squat and leg press', venue: 'Med Sci Sports Exerc, 33(9):1552–1566', url: 'https://pubmed.ncbi.nlm.nih.gov/11528346/', tag: 'PubMed 11528346' },
  baumbach2014: { authors: 'Baumbach SF et al.', year: 2014, title: 'The influence of knee position on ankle dorsiflexion - a biometric study', venue: 'BMC Musculoskelet Disord, 15:246', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4118219/', tag: '原文表 2' },
  demers2018: { authors: 'Demers E et al.', year: 2018, title: 'The Effect of Stance Width and Anthropometrics on Joint Range of Motion in the Lower Extremities during a Back Squat', venue: 'Int J Exerc Sci, 11(1):764–775', url: 'https://intjexersci.com/files/ijes/vol11/iss1/9.pdf', tag: '原文圖 1' },
  gorsic2020: { authors: 'Goršič M et al.', year: 2020, title: 'Biomechanical comparisons of back and front squats with a straight bar and four squats with a transformer bar', venue: 'Sports Biomech, 23(2):166–181（2024 紙本；2020 線上）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8106690/', tag: '原文表 2' },
  larsen2021: { authors: 'Larsen S et al.', year: 2021, title: 'Effects of Stance Width and Barbell Placement on Kinematics, Kinetics, and Myoelectric Activity in Back Squats', venue: 'Front Sports Act Living, 3:719013', url: 'https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2021.719013/full', tag: '原文表 3' },
  zawadka2020: { authors: 'Zawadka M et al.', year: 2020, title: 'How Are Squat Timing and Kinematics in The Sagittal Plane Related to Squat Depth?', venue: 'J Sports Sci Med, 19(3):500–507', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7429430/', tag: '原文表 2' },
  paoli2009: { authors: 'Paoli A, Marcolin G, Petrone N', year: 2009, title: 'The effect of stance width on the electromyographical activity of eight superficial thigh muscles during back squat with different bar loads', venue: 'J Strength Cond Res, 23(1):246–250', url: 'https://pubmed.ncbi.nlm.nih.gov/19130646/', tag: 'PubMed 19130646' },
  bryanton2012: { authors: 'Bryanton MA et al.', year: 2012, title: 'Effect of squat depth and barbell load on relative muscular effort in squatting', venue: 'J Strength Cond Res, 26(10):2820–2828', url: 'https://pubmed.ncbi.nlm.nih.gov/22797000/', tag: 'PubMed 22797000' },
  kubo2019: { authors: 'Kubo K, Ikebukuro T, Yata H', year: 2019, title: 'Effects of squat training with different depths on lower limb muscle volumes', venue: 'Eur J Appl Physiol, 119(9):1933–1942', url: 'https://pubmed.ncbi.nlm.nih.gov/31230110/', tag: 'PubMed 31230110' },
  illmeier2023: { authors: 'Illmeier G, Rechberger JS', year: 2023, title: 'The limitations of anterior knee displacement during different barbell squat techniques: A comprehensive review', venue: 'J Clin Med, 12(8):2955', url: 'https://pubmed.ncbi.nlm.nih.gov/37109294/', tag: 'PubMed 37109294' },
  lu2022heel: { authors: 'Lu Z et al.', year: 2022, title: 'Effect of Heel Lift Insoles on Lower Extremity Muscle Activation and Joint Work during Barbell Squats', venue: 'Bioengineering, 9(7):301', url: 'https://doi.org/10.3390/bioengineering9070301', tag: 'DOI' },
  vandentillaar2020: { authors: 'van den Tillaar R, Knutli TR, Larsen S', year: 2020, title: 'The effects of barbell placement on kinematics and muscle activation around the sticking region in squats', venue: 'Front Sports Act Living, 2:604177', url: 'https://pubmed.ncbi.nlm.nih.gov/33345183/', tag: 'PubMed 33345183' },
  glassbrook2017: { authors: 'Glassbrook DJ et al.', year: 2017, title: 'A review of the biomechanical differences between the high-bar and low-bar back-squat', venue: 'J Strength Cond Res, 31(9):2618–2634', url: 'https://pubmed.ncbi.nlm.nih.gov/28570490/', tag: 'PubMed 28570490' },
  glassbrook2019: { authors: 'Glassbrook DJ et al.', year: 2019, title: 'The high-bar and low-bar back-squats: A biomechanical analysis', venue: 'J Strength Cond Res, 33(Suppl 1):S1–S18', url: 'https://doi.org/10.1519/JSC.0000000000001836', tag: 'DOI' },
  murawa2020: { authors: 'Murawa M et al.', year: 2020, title: 'Muscle activation varies between high-bar and low-bar back squat', venue: 'PeerJ, 8:e9256', url: 'https://pubmed.ncbi.nlm.nih.gov/32551198/', tag: 'PubMed 32551198' },
  russell1989: { authors: 'Russell PJ, Phillips SJ', year: 1989, title: 'A preliminary comparison of front and back squat exercises', venue: 'Res Q Exerc Sport, 60(3):201–208', url: 'https://pubmed.ncbi.nlm.nih.gov/2489844/', tag: 'PubMed 2489844' },
  gullett2009: { authors: 'Gullett JC et al.', year: 2009, title: 'A biomechanical comparison of back and front squats in healthy trained individuals', venue: 'J Strength Cond Res, 23(1):284–292', url: 'https://pubmed.ncbi.nlm.nih.gov/19002072/', tag: 'PubMed 19002072' },
  yavuz2015: { authors: 'Yavuz HU et al.', year: 2015, title: 'Kinematic and EMG activities during front and back squat variations in maximum loads', venue: 'J Sports Sci, 33(10):1058–1066', url: 'https://pubmed.ncbi.nlm.nih.gov/25630691/', tag: 'PubMed 25630691' },
  krzyszkowski2020: { authors: 'Krzyszkowski J, Kipp K', year: 2020, title: 'Load-dependent mechanical demands of the lower extremity during the back and front squat', venue: 'J Sports Sci, 38(17):2005–2012', url: 'https://pubmed.ncbi.nlm.nih.gov/32544021/', tag: 'PubMed 32544021' },
  schwanbeck2009: { authors: 'Schwanbeck S, Chilibeck PD, Binsted G', year: 2009, title: 'A comparison of free weight squat to Smith machine squat using electromyography', venue: 'J Strength Cond Res, 23(9):2588–2591', url: 'https://pubmed.ncbi.nlm.nih.gov/19855308/', tag: 'PubMed 19855308' },
  lifefitness_smith: { authors: 'Hammer Strength / Life Fitness', year: null, title: 'Smith Machine（7° 傾斜滑軌規格）', venue: '原廠產品規格頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/benches/smith-machine', tag: '原廠規格' },
  lifefitness_smith_vertical: { authors: 'Hammer Strength / Life Fitness', year: null, title: 'Plate Loaded Vertical Smith Machine（HSSMV）', venue: '原廠產品規格頁', url: 'https://www.lifefitness.com/de-de/produkte/strength-training/stationen-mit-gewichtsscheiben/plate-loaded-vertical-smith-machine', tag: '原廠規格' },
  titanium_legpress: { authors: 'Titanium Strength', year: null, title: 'Genesis 45-Degree Leg Press（GS-45LP）', venue: '原廠產品規格 PDF', url: 'https://www.titaniumstrength.co.uk/productpdf/download/file/id/1402/name/45-Degree_Leg_Press.pdf/', tag: '原廠規格' },
  hs_glutedrive: { authors: 'Hammer Strength', year: null, title: 'Plate Loaded Glute Drive', venue: '原廠產品頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/hammer-strength-plate-loaded-glute-drive', tag: '原廠規格' },
  hs_beltsquat: { authors: 'Hammer Strength', year: null, title: 'Plate Loaded Belt Squat', venue: '原廠產品頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/hammer-strength-plate-loaded-belt-squat', tag: '原廠規格' },
  hs_pendulum: { authors: 'Hammer Strength', year: null, title: 'Plate Loaded Pendulum-X Squat', venue: '原廠產品頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/pendulum-x-squat', tag: '原廠規格' },
  wo2026072887: { authors: 'Life Fitness, LLC', year: 2026, title: 'Pendulum squat exercise machines（WO2026072887A3）', venue: 'WIPO 專利申請', url: 'https://patents.google.com/patent/WO2026072887A3/en', tag: '專利公開' },
  joseph2020: { authors: 'Joseph L, Reilly J, Sweezey K, Waugh R, Carlson LA, Lawrence MA', year: 2020, title: 'Activity of Trunk and Lower Extremity Musculature: Comparison Between Parallel Back Squats and Belt Squats', venue: 'J Hum Kinet, 72:223–228', url: 'https://pubmed.ncbi.nlm.nih.gov/32269663/', tag: 'PubMed 32269663' },
  layer2018: { authors: 'Layer JS, Grenz C, Hinshaw TJ, Smith DT, Barrett SF, Dai B', year: 2018, title: 'Kinetic Analysis of Isometric Back Squats and Isometric Belt Squats', venue: 'J Strength Cond Res, 32(12):3301–3309', url: 'https://pubmed.ncbi.nlm.nih.gov/30273281/', tag: 'PubMed 30273281' },
  lf_seatedpress: { authors: 'Life Fitness', year: null, title: 'Insignia Series Seated Leg Press', venue: '原廠產品頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/selectorized/insignia-series-seated-leg-press', tag: '原廠規格' },
  lf_row: { authors: 'Hammer Strength', year: null, title: 'Plate Loaded Iso-Lateral Row', venue: '原廠產品頁', url: 'https://www.lifefitness.com/en-gb/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-row', tag: '原廠規格' },
  rogue_indytbar: { authors: 'Rogue Fitness', year: null, title: 'Rogue Indy T-Bar Row', venue: '原廠產品頁', url: 'https://www.roguefitness.com/rogue-indy-t-bar-row-kit', tag: '原廠規格' },
  lifefitness_crossover: { authors: 'Life Fitness', year: null, title: 'Adjustable Cable Crossover（LCM-CC）', venue: '原廠產品規格頁', url: 'https://www.lifefitness.com/en-eu/catalog/strength-training/cable-machines-functional-trainers/adjustable-cable-crossover', tag: '原廠規格' },
  rep_hex: { authors: 'REP Fitness', year: null, title: 'Hex Dumbbells（KG）', venue: '原廠產品規格頁', url: 'https://repfitness.com/products/hex-dumbbells-kg', tag: '原廠規格' },
  lifefitness_pulldown: { authors: 'Hammer Strength / Life Fitness', year: null, title: 'Select Lat Pulldown（HS-PD，1:1 滑輪下拉機規格）', venue: '原廠產品規格頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/selectorized/hammer-strength-select-lat-pulldown', tag: '原廠規格' },
  lifefitness_pulldown_row: { authors: 'Hammer Strength / Life Fitness', year: null, title: 'Pulldown Row（1:1 下拉與低拉划船機規格）', venue: '原廠產品規格頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/cable-machines-functional-trainers/hammer-strength-pulldown-row', tag: '原廠規格' },
  lifefitness_pwrplay: { authors: 'Life Fitness', year: null, title: 'PWR Play Cable Stations（1:1 低拉與 2:1 多功能可調滑輪柱規格）', venue: '原廠產品規格頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/cable-machines-functional-trainers/pwr-play', tag: '原廠規格' },
  lifefitness_chestpress: { authors: 'Life Fitness', year: null, title: 'Insignia Series Chest Press（內聚弧線胸推機規格）', venue: '原廠產品規格頁', url: 'https://www.lifefitness.com/en-us/catalog/strength-training/selectorized/insignia-series-chest-press', tag: '原廠規格' },
  dasilva2008: { authors: 'Da Silva EM et al.', year: 2008, title: 'Analysis of muscle activation during different leg press exercises at submaximum effort levels', venue: 'J Strength Cond Res, 22(4):1059–1065', url: 'https://pubmed.ncbi.nlm.nih.gov/18545207/', tag: 'PubMed 18545207' },
  lyons2026: { authors: 'Lyons M et al.', year: 2026, title: 'The effects of the conventional deadlift and Romanian deadlift on muscle activation and joint angles at a submaximal intensity', venue: 'Graduate J Sports Sci Coaching Manag Rehabil, 2(1):29–41', url: 'https://journals.northumbria.ac.uk/index.php/gjsscmr/article/view/1595', tag: '期刊頁' },
  ishida2007: { authors: 'Ishida H et al.', year: 2007, title: 'An Electromyographic Analysis of Trunk and Hip Extensor Muscles During Isometric Pulling Up in the Forward Bending Posture', venue: 'Phys Ther Jpn, 34(3):74–78', url: 'https://www.jstage.jst.go.jp/article/rigaku/34/3/34_KJ00004621606/_article/-char/en', tag: '期刊頁' },
  buonsenso2025: { authors: 'Buonsenso A et al.', year: 2025, title: 'Electromyographic Analysis of Back Muscle Activation During Lat Pulldown Exercise: Effects of Grip Variations and Forearm Orientation', venue: 'J Funct Morphol Kinesiol, 10(3):345', url: 'https://pubmed.ncbi.nlm.nih.gov/40981044/', tag: 'PubMed 40981044' },
  martinfuentes2022lp: { authors: 'Martín-Fuentes I et al.', year: 2022, title: 'Influence of Feet Position and Execution Velocity on Muscle Activation and Kinematic Parameters During the Inclined Leg Press Exercise', venue: 'Sports Health, 14(3):317–327', url: 'https://pubmed.ncbi.nlm.nih.gov/34085847/', tag: 'PubMed 34085847' },
  ferrimarini2022: { authors: 'Ferri Marini C et al.', year: 2022, title: 'Barbell load distribution and lifting velocity affect bench press exercise volume and perceived exertion', venue: 'PLOS ONE, 17(12):e0278909', url: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0278909', tag: '期刊頁' },
  oliveira2009curl: { authors: 'Oliveira LF et al.', year: 2009, title: 'Effect of the shoulder position on the biceps brachii EMG in different dumbbell curls', venue: 'J Sports Sci Med, 8(1):24–29', url: 'https://jssm.org/jssm-08-24.xml-Fulltext', tag: '期刊頁' },
  mckenzie2022fatigue: { authors: 'McKenzie A et al.', year: 2022, title: 'Fatigue Increases Muscle Activations but Does Not Change Maximal Joint Angles during the Bar Dip', venue: 'Int J Environ Res Public Health, 19(21):14390', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9659300/', tag: 'PMC 全文' },
  cholewicki1991: { authors: 'Cholewicki J, McGill SM, Norman RW', year: 1991, title: 'Lumbar spine loads during the lifting of extremely heavy weights', venue: 'Med Sci Sports Exerc, 23(10):1179–1186', url: 'https://pubmed.ncbi.nlm.nih.gov/1758295/', tag: 'PubMed 1758295' },
  escamilla2000: { authors: 'Escamilla RF et al.', year: 2000, title: 'A three-dimensional biomechanical analysis of sumo and conventional style deadlifts', venue: 'Med Sci Sports Exerc, 32(7):1265–1275', url: 'https://pubmed.ncbi.nlm.nih.gov/10912892/', tag: 'PubMed 10912892' },
  escamilla2002: { authors: 'Escamilla RF et al.', year: 2002, title: 'An electromyographic analysis of sumo and conventional style deadlifts', venue: 'Med Sci Sports Exerc, 34(4):682–688', url: 'https://pubmed.ncbi.nlm.nih.gov/11932579/', tag: 'PubMed 11932579' },
  martinfuentes2020: { authors: 'Martín-Fuentes I, Oliva-Lozano JM, Muyor JM', year: 2020, title: 'Electromyographic activity in deadlift exercise and its variants. A systematic review', venue: 'PLoS ONE, 15(2):e0229507', url: 'https://pubmed.ncbi.nlm.nih.gov/32107499/', tag: 'PubMed 32107499' },
  rogacion2024: { authors: 'Rogacion CR et al.', year: 2024, title: 'Differences in Joint Kinematics and Electromyography Activity among the Conventional, Block, and Deficit Deadlifts（研討會摘要）', venue: 'IJES Conference Proceedings, 14(4):Article 68', url: 'https://digitalcommons.wku.edu/ijesab/vol14/iss4/68', tag: '研討會摘要' },
  mcallister2014: { authors: 'McAllister MJ et al.', year: 2014, title: 'Muscle activation during various hamstring exercises', venue: 'J Strength Cond Res, 28(6):1573–1580', url: 'https://pubmed.ncbi.nlm.nih.gov/24149748/', tag: 'PubMed 24149748' },
  vigotsky2015: { authors: 'Vigotsky AD, Harper EN, Ryan DR, Contreras B', year: 2015, title: 'Effects of load on good morning kinematics and EMG activity', venue: 'PeerJ, 3:e708', url: 'https://pubmed.ncbi.nlm.nih.gov/25653899/', tag: 'PubMed 25653899' },
  contreras2015: { authors: 'Contreras B et al.', year: 2015, title: 'A comparison of gluteus maximus, biceps femoris, and vastus lateralis electromyographic activity in the back squat and barbell hip thrust exercises', venue: 'J Appl Biomech, 31(6):452–458', url: 'https://pubmed.ncbi.nlm.nih.gov/26214739/', tag: 'PubMed 26214739' },
  krauseneto2020: { authors: 'Krause Neto W et al.', year: 2020, title: 'Gluteus maximus activation during common strength and hypertrophy exercises: A systematic review', venue: 'J Sports Sci Med, 19(1):195–203', url: 'https://pubmed.ncbi.nlm.nih.gov/32132843/', tag: 'PubMed 32132843' },
  collazogarcia2020: { authors: 'Collazo García CL et al.', year: 2020, title: 'Differences in the electromyographic activity of lower-body muscles in hip thrust variations', venue: 'J Strength Cond Res, 34(9):2449–2455', url: 'https://doi.org/10.1519/JSC.0000000000002859', tag: 'DOI' },
  kennedy2024: { authors: 'Kennedy D et al.', year: 2024, title: 'Electromyographic differences of the gluteus maximus, gluteus medius, biceps femoris, and vastus lateralis between the barbell hip thrust and barbell glute bridge', venue: 'Sports Biomech, 23(12):2935–2949', url: 'https://pubmed.ncbi.nlm.nih.gov/35586943/', tag: 'PubMed 35586943' },
  lehman2005: { authors: 'Lehman GJ', year: 2005, title: 'The influence of grip width and forearm pronation/supination on upper-body myoelectric activity during the flat bench press', venue: 'J Strength Cond Res, 19(3):587–591', url: 'https://pubmed.ncbi.nlm.nih.gov/16095407/', tag: 'PubMed 16095407' },
  saeterbakken2017: { authors: 'Saeterbakken AH et al.', year: 2017, title: 'The effects of bench press variations in competitive athletes on muscle activity and performance', venue: 'J Hum Kinet, 57:61–71', url: 'https://pubmed.ncbi.nlm.nih.gov/28713459/', tag: 'PubMed 28713459' },
  rodriguezridao2020: { authors: 'Rodríguez-Ridao D et al.', year: 2020, title: 'Effect of five bench inclinations on the electromyographic activity of the pectoralis major, anterior deltoid, and triceps brachii during the bench press exercise', venue: 'Int J Environ Res Public Health, 17(19):7339', url: 'https://doi.org/10.3390/ijerph17197339', tag: 'DOI' },
  lauver2016: { authors: 'Lauver JD, Cayot TE, Scheuermann BW', year: 2016, title: 'Influence of bench angle on upper extremity muscular activation during bench press exercise', venue: 'Eur J Sport Sci, 16(3):309–316', url: 'https://pubmed.ncbi.nlm.nih.gov/25799093/', tag: 'PubMed 25799093' },
  floorpress2026: { authors: 'JSCR', year: 2026, title: 'Isometric floor press: A valid, reliable, and practical field-based assessment of upper-body strength（等長測試研究）', venue: 'J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000005585', tag: 'DOI' },
  schick2010: { authors: 'Schick EE et al.', year: 2010, title: 'A comparison of muscle activation between a Smith machine and free weight bench press', venue: 'J Strength Cond Res, 24(3):779–784', url: 'https://pubmed.ncbi.nlm.nih.gov/20093960/', tag: 'PubMed 20093960' },
  saeterbakken2011: { authors: 'Saeterbakken AH, van den Tillaar R, Fimland MS', year: 2011, title: 'A comparison of muscle activity and 1-RM strength of three chest-press exercises with different stability requirements', venue: 'J Sports Sci, 29(5):533–538', url: 'https://pubmed.ncbi.nlm.nih.gov/21225489/', tag: 'PubMed 21225489' },
  saeterbakken2013: { authors: 'Saeterbakken AH, Fimland MS', year: 2013, title: 'Effects of body position and loading modality on muscle activity and strength in shoulder presses', venue: 'J Strength Cond Res, 27(7):1824–1831', url: 'https://pubmed.ncbi.nlm.nih.gov/23096062/', tag: 'PubMed 23096062' },
  fenwick2009: { authors: 'Fenwick CMJ, Brown SHM, McGill SM', year: 2009, title: 'Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness', venue: 'J Strength Cond Res, 23(2):350–358', url: 'https://pubmed.ncbi.nlm.nih.gov/19197209/', tag: 'PubMed 19197209' },
  saeterbakken2015: { authors: 'Saeterbakken A et al.', year: 2015, title: 'The effect of performing bi- and unilateral row exercises on core muscle activation', venue: 'Int J Sports Med, 36(11):900–905', url: 'https://pubmed.ncbi.nlm.nih.gov/26134664/', tag: 'PubMed 26134664' },
  fischer2025: { authors: 'Fischer J et al.', year: 2025, title: 'Impact of different ranges of motion in the prone barbell row on muscle excitation', venue: 'J Electromyogr Kinesiol, 83:103025', url: 'https://pubmed.ncbi.nlm.nih.gov/40513198/', tag: 'PubMed 40513198' },
  kleiber2015: { authors: 'Kleiber T, Kunz L, Disselhorst-Klug C', year: 2015, title: 'Muscular coordination of biceps brachii and brachioradialis in elbow flexion with respect to hand position', venue: 'Front Physiol, 6:215', url: 'https://pubmed.ncbi.nlm.nih.gov/26300781/', tag: 'PubMed 26300781' },
  lehman2004: { authors: 'Lehman GJ et al.', year: 2004, title: 'Variations in muscle activation levels during traditional latissimus dorsi weight training exercises: An experimental study', venue: 'Dyn Med, 3(1):4', url: 'https://pubmed.ncbi.nlm.nih.gov/15228624/', tag: 'PubMed 15228624' },
  vasconcelos2023: { authors: 'de Abreu Vasconcelos CMW et al.', year: 2023, title: 'Effect of different grip position and shoulder-abduction angle on muscle strength and activation during the seated cable row', venue: 'Int J Strength Cond, 3(1)', url: 'https://doi.org/10.47206/ijsc.v3i1.190', tag: 'DOI' },
  padovan2025: { authors: 'Padovan R et al.', year: 2025, title: 'High-density surface electromyography excitation of prime movers in the narrow vs. wide grip seated row exercise', venue: 'J Hum Kinet', url: 'https://doi.org/10.5114/jhk/209550', tag: 'DOI' },
  mcallister2013: { authors: 'McAllister MJ et al.', year: 2013, title: 'Effect of grip width on electromyographic activity during the upright row', venue: 'J Strength Cond Res, 27(1):181–187', url: 'https://pubmed.ncbi.nlm.nih.gov/22362088/', tag: 'PubMed 22362088' },
  signorile2002: { authors: 'Signorile JF, Zink AJ, Szwed SP', year: 2002, title: 'A comparative electromyographical investigation of muscle utilization patterns using various hand positions during the lat pull-down', venue: 'J Strength Cond Res, 16(4):539–546', url: 'https://pubmed.ncbi.nlm.nih.gov/12423182/', tag: 'PubMed 12423182' },
  lusk2010: { authors: 'Lusk SJ, Hale BD, Russell DM', year: 2010, title: 'Grip width and forearm orientation effects on muscle activity during the lat pull-down', venue: 'J Strength Cond Res, 24(7):1895–1900', url: 'https://pubmed.ncbi.nlm.nih.gov/20543740/', tag: 'PubMed 20543740' },
  andersen2014: { authors: 'Andersen V et al.', year: 2014, title: 'Effects of grip width on muscle strength and activation in the lat pull-down', venue: 'J Strength Cond Res, 28(4):1135–1142', url: 'https://pubmed.ncbi.nlm.nih.gov/24662157/', tag: 'PubMed 24662157' },
  knapik1983: { authors: 'Knapik JJ et al.', year: 1983, title: 'Isometric, isotonic, and isokinetic torque variations in four muscle groups through a range of joint motion', venue: 'Phys Ther, 63(6):938–947', url: 'https://pubmed.ncbi.nlm.nih.gov/6856681/', tag: 'PubMed 6856681' },
  kulig1984: { authors: 'Kulig K, Andrews JG, Hay JG', year: 1984, title: 'Human strength curves', venue: 'Exerc Sport Sci Rev, 12:417–466', url: 'https://pubmed.ncbi.nlm.nih.gov/6376139/', tag: 'PubMed 6376139' },
  marginson2001: { authors: 'Marginson V, Eston R', year: 2001, title: 'The relationship between torque and joint angle during knee extension in boys and men', venue: 'J Sports Sci, 19(11):875–880', url: 'https://pubmed.ncbi.nlm.nih.gov/11695509/', tag: 'PubMed 11695509' },
  folland2008: { authors: 'Folland JP, Morris B', year: 2008, title: 'Variable-cam resistance training machines: do they match the angle-torque relationship in humans?', venue: 'J Sports Sci, 26(2):163–169', url: 'https://pubmed.ncbi.nlm.nih.gov/17885926/', tag: 'PubMed 17885926' },
  dacosta2026: { authors: 'da Costa-Machado RA et al.', year: 2026, title: 'Validation of a Novel Variable-Cam System: Electromyographic and Kinetic Analysis', venue: 'Applied Sciences, 16(6):2633', url: 'https://doi.org/10.3390/app16062633', tag: 'DOI' },
  onishi2002: { authors: 'Onishi H et al.', year: 2002, title: 'EMG-angle relationship of the hamstring muscles during maximum knee flexion', venue: 'J Electromyogr Kinesiol, 12(5):399–406', url: 'https://pubmed.ncbi.nlm.nih.gov/12223173/', tag: 'PubMed 12223173' },
  beyer2019: { authors: 'Beyer EB, Lunden JB, Russell Giveans M', year: 2019, title: 'Medial and lateral hamstrings response and force production at varying degrees of knee flexion and tibial rotation in healthy individuals', venue: 'Int J Sports Phys Ther, 14(3):376–383', url: 'https://pubmed.ncbi.nlm.nih.gov/31681497/', tag: 'PubMed 31681497' },
  maeo2021: { authors: 'Maeo S et al.', year: 2021, title: 'Greater hamstrings muscle hypertrophy but similar damage protection after training at long versus short muscle lengths', venue: 'Med Sci Sports Exerc, 53(4):825–837', url: 'https://pubmed.ncbi.nlm.nih.gov/33009197/', tag: 'PubMed 33009197' },
  maeo2023: { authors: 'Maeo S et al.', year: 2023, title: 'Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position', venue: 'Eur J Sport Sci, 23(7):1240–1250', url: 'https://pubmed.ncbi.nlm.nih.gov/35819335/', tag: 'PubMed 35819335' },
  hussain2020: { authors: 'Hussain J et al.', year: 2020, title: 'Muscle fatigue in the three heads of triceps brachii during intensity and speed variations of triceps push-down exercise', venue: 'Front Physiol, 11:112', url: 'https://pubmed.ncbi.nlm.nih.gov/32153422/', tag: 'PubMed 32153422' },
  oliveira2009: { authors: 'Oliveira AS, Gonçalves M', year: 2009, title: 'Positioning during resistance elbow flexor exercise affects electromyographic activity, heart rate, and perceived exertion', venue: 'J Strength Cond Res, 23(3):854–862', url: 'https://pubmed.ncbi.nlm.nih.gov/19387393/', tag: 'PubMed 19387393' },
  marcolin2018: { authors: 'Marcolin G et al.', year: 2018, title: 'Differences in electromyographic activity of biceps brachii and brachioradialis while performing three variants of curl', venue: 'PeerJ, 6:e5165', url: 'https://pubmed.ncbi.nlm.nih.gov/30013836/', tag: 'PubMed 30013836' },
  andersen2008: { authors: 'Andersen LL et al.', year: 2008, title: 'Muscle activation during selected strength exercises in women with chronic neck muscle pain', venue: 'Phys Ther, 88(6):703–711', url: 'https://pubmed.ncbi.nlm.nih.gov/18339796/', tag: 'PubMed 18339796' },
  pizzari2014: { authors: 'Pizzari T et al.', year: 2014, title: 'Modifying a shrug exercise can facilitate the upward rotator muscles of the scapula', venue: 'Clin Biomech, 29(2):201–205', url: 'https://pubmed.ncbi.nlm.nih.gov/24342452/', tag: 'PubMed 24342452' },
  rochajunior2007: { authors: 'Rocha Júnior VA, Gentil P, Oliveira E, do Carmo J', year: 2007, title: 'Comparison among the EMG activity of the pectoralis major, anterior deltoidis and triceps brachii during the bench press and peck deck exercises', venue: 'Rev Bras Med Esporte, 13(1):43–46', url: 'https://doi.org/10.1590/S1517-86922007000100012', tag: 'DOI' },
  gentil2007: { authors: 'Gentil P, Oliveira E, de Araújo Rocha Júnior V, do Carmo J, Bottaro M', year: 2007, title: 'Effects of exercise order on upper-body muscle activation and exercise performance', venue: 'J Strength Cond Res, 21(4):1082–1086', url: 'https://pubmed.ncbi.nlm.nih.gov/18076251/', tag: 'PubMed 18076251' },
  welsch2005: { authors: 'Welsch EA, Bird MJ, Mayhew JL', year: 2005, title: 'Electromyographic activity of the pectoralis major and anterior deltoid muscles during three upper-body lifts', venue: 'J Strength Cond Res, 19(2):449–452', url: 'https://pubmed.ncbi.nlm.nih.gov/15903389/', tag: 'PubMed 15903389' },
  solstad2020: { authors: 'Solstad TE et al.', year: 2020, title: 'A comparison of muscle activation between barbell bench press and dumbbell flyes in resistance-trained males', venue: 'J Sports Sci Med, 19(4):645–651', url: 'https://pubmed.ncbi.nlm.nih.gov/33239937/', tag: 'PubMed 33239937' },
  lee2019: { authors: 'Lee HM', year: 2019, title: 'Force direction and arm position affect contribution of clavicular and sternal parts of pectoralis major muscle during muscle strength testing', venue: 'J Hand Ther, 32(1):71–79', url: 'https://pubmed.ncbi.nlm.nih.gov/28943236/', tag: 'PubMed 28943236' },
  ackland2008: { authors: 'Ackland DC, Pak P, Richardson M, Pandy MG', year: 2008, title: 'Moment arms of the muscles crossing the anatomical shoulder', venue: 'J Anat, 213(4):383–390', url: 'https://pubmed.ncbi.nlm.nih.gov/18691376/', tag: 'PubMed 18691376' },
  signorile2017: { authors: 'Signorile JF et al.', year: 2017, title: 'Differences in muscle activation and kinematics between cable-based and selectorized weight training', venue: 'J Strength Cond Res, 31(2):313–322', url: 'https://pubmed.ncbi.nlm.nih.gov/28129277/', tag: 'PubMed 28129277' },
  andersen2021_backext: { authors: 'Andersen V et al.', year: 2021, title: 'Comparison of Muscle Activity in Three Single-Joint, Hip Extension Exercises in Resistance-Trained Women', venue: 'J Sports Sci Med, 20(2):181–186', url: 'https://pubmed.ncbi.nlm.nih.gov/33948095/', tag: 'PubMed 33948095' },
  paz2022_hipabd: { authors: 'de Almeida Paz I et al.', year: 2022, title: 'Hip abduction machine is better than free weights to target the gluteus medius while minimizing tensor fascia latae activation', venue: 'J Bodyw Mov Ther, 30:160–167', url: 'https://pubmed.ncbi.nlm.nih.gov/35500965/', tag: 'PubMed 35500965' },
  kinoshita2023_calf: { authors: 'Kinoshita M et al.', year: 2023, title: 'Triceps surae muscle hypertrophy is greater after standing versus seated calf-raise training', venue: 'Front Physiol, 14:1272106', url: 'https://pubmed.ncbi.nlm.nih.gov/38156065/', tag: 'PubMed 38156065' },
  paz2021_calf: { authors: 'Paz GA et al.', year: 2021, title: 'Myoelectric activity of the gastrocnemius during plantar flexion in a standing versus seated position and with a neutral or dorsiflexed ankle: A pilot study', venue: 'J Bodyw Mov Ther', url: 'https://pubmed.ncbi.nlm.nih.gov/33992275/', tag: 'PubMed 33992275' },
  farias2017: { authors: 'Farias DA et al.', year: 2017, title: 'Maximal strength performance and muscle activation for the bench press and triceps extension exercises adopting dumbbell, barbell, and machine modalities over multiple sets', venue: 'J Strength Cond Res, 31(7):1879–1887', url: 'https://pubmed.ncbi.nlm.nih.gov/27669189/', tag: 'PubMed 27669189' },
  coratella2020: { authors: 'Coratella G et al.', year: 2020, title: 'An electromyographic analysis of lateral raise variations and frontal raise in competitive bodybuilders', venue: 'Int J Environ Res Public Health, 17(17):6015', url: 'https://pubmed.ncbi.nlm.nih.gov/32824894/', tag: 'PubMed 32824894' },
  campos2020: { authors: 'Campos YAC et al.', year: 2020, title: 'Different shoulder exercises affect the activation of deltoid portions in resistance-trained individuals', venue: 'J Hum Kinet, 75:5–14', url: 'https://pubmed.ncbi.nlm.nih.gov/33312291/', tag: 'PubMed 33312291' },
  reinold2007: { authors: 'Reinold MM et al.', year: 2007, title: 'Electromyographic analysis of the supraspinatus and deltoid muscles during 3 common rehabilitation exercises', venue: 'J Athl Train, 42(4):464–469', url: 'https://pubmed.ncbi.nlm.nih.gov/18174934/', tag: 'PubMed 18174934' },
  coratella2023: { authors: 'Coratella G et al.', year: 2023, title: 'Biceps brachii and brachioradialis excitation in biceps curl exercise: different handgrips, different synergy', venue: 'Sports (Basel), 11(3):64', url: 'https://pubmed.ncbi.nlm.nih.gov/36976950/', tag: 'PubMed 36976950' },
  schoenfeld2013: { authors: 'Schoenfeld B et al.', year: 2013, title: 'Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise', venue: 'J Strength Cond Res, 27(10):2644–2649', url: 'https://pubmed.ncbi.nlm.nih.gov/23302754/', tag: 'PubMed 23302754' },
  franke2015: { authors: 'Franke RA et al.', year: 2015, title: 'Analysis of anterior, middle and posterior deltoid activation during single and multijoint exercises', venue: 'J Sports Med Phys Fitness, 55(7–8):714–721', url: 'https://pubmed.ncbi.nlm.nih.gov/24947920/', tag: 'PubMed 24947920' },
  collins2021: { authors: 'Collins KS et al.', year: 2021, title: 'Differences in muscle activity and kinetics between the goblet squat and landmine squat in men and women', venue: 'J Strength Cond Res, 35(10):2661–2668', url: 'https://pubmed.ncbi.nlm.nih.gov/34341315/', tag: 'PubMed 34341315' },
  maeo2023triceps: { authors: 'Maeo S et al.', year: 2023, title: 'Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position', venue: 'Eur J Sport Sci, 23(7):1240–1250', url: 'https://pubmed.ncbi.nlm.nih.gov/35819335/', tag: 'PubMed 35819335' },
  kobayashi2026curl: { authors: 'Kobayashi Y et al.', year: 2026, title: 'Exercise-specific preferential hypertrophy of individual elbow flexor muscles after incline versus preacher dumbbell curl training', venue: 'J Sports Sci, 44(23):3288–3301', url: 'https://pubmed.ncbi.nlm.nih.gov/42829982/', tag: 'PubMed 42829982' },
  rep_ab3100: { authors: 'REP Fitness', year: null, title: 'AB-3100 Adjustable Weight Bench', venue: '原廠產品規格頁', url: 'https://hu.repfitness.com/products/ab-3100-adjustable-weight-bench', tag: '原廠規格' },
  ipf_rules: { authors: 'International Powerlifting Federation (IPF)', year: null, title: 'Technical Rules Book — Bench Specifications (≥ 1.22 m × 29–32 cm × 42–45 cm)', venue: '官方技術規則頁', url: 'https://www.powerlifting.sport/rules/codes/info/technical-rules', tag: '競賽規範' },
  helme2022: { authors: 'Helme M, Emmonds S, Low C', year: 2022, title: 'Is the Rear Foot Elevated Split Squat Unilateral? An Investigation Into the Kinetic and Kinematic Demands', venue: 'J Strength Cond Res, 36(7):1781–1787', url: 'https://pubmed.ncbi.nlm.nih.gov/32796420/', tag: 'PubMed 32796420' },
  arakawa2023: { authors: 'Arakawa H, Mori M, Tanimoto M', year: 2023, title: 'Greater Hip Moments in Rear-Foot-Elevated Split Squats Than in Conventional Back Squats With the Same Relative Intensity of Loads', venue: 'J Strength Cond Res, 37(5):1009–1016', url: 'https://pubmed.ncbi.nlm.nih.gov/36542838/', tag: 'PubMed 36542838' },
  song2023: { authors: 'Song Q, Ma M, Liu H, Wei X, Chen X', year: 2023, title: 'Effects of step lengths on biomechanical characteristics of lower extremity during split squat movement', venue: 'Front Bioeng Biotechnol, 11:1277493', url: 'https://pubmed.ncbi.nlm.nih.gov/38026855/', tag: 'PubMed 38026855' },
  mausehund2019: { authors: 'Mausehund L, Skard AE, Krosshaug T', year: 2019, title: 'Muscle Activation in Unilateral Barbell Exercises: Implications for Strength Training and Rehabilitation', venue: 'J Strength Cond Res, 33(Suppl 1):S85–S94', url: 'https://pubmed.ncbi.nlm.nih.gov/29870422/', tag: 'PubMed 29870422' },
};

// 以清單 ID 為鍵的動作假設與參考文獻
export const SOURCES = {
  'split-squat': {
    assumptions: [
      '雙側分腿求解：右腿＝前腿（工作腿），左腿＝後腿，換邊僅鏡像畫面、數值不變。軀幹維持左右對稱（無側屈與軸旋）。',
      '預設槓重 0.6× 體重（75 kg 身材為 45 kg）、前後站距 0.38× 身高、軀幹前傾 10°、前腳負重比例 70%，均為教學示範預設（未查證）；兩腳垂直力由姿勢重心與力矩平衡求出。',
      '兩腳之間成對水平力 H（前腳受力向後、後腳受力向前為正）取使兩腿總肌肉成本 Σa²/pref 最小的值，受每隻腳摩擦錐 |水平力| ≤ μ·垂直力（μ = 0.5 估計、未查證）約束；三維偏航平衡另要求水平力沿兩腳接觸點連線。此封閉假設對前後腿髖膝力矩影響可達數倍。',
    ],
    refs: ['song2023', 'mausehund2019'],
  },
  'db-bulgarian-split-squat': {
    assumptions: [
      '雙側分腿求解：右腿＝前腿（工作腿），左腿＝後腿；雙手各持同重啞鈴（預設每顆 14 kg，共 28 kg，未查證），軀幹保持左右對稱。',
      '後腳腳背置於橫置 42 cm 標準平凳上（墊寬 1.22 m × 深 0.32 m × 高 0.42 m，對應 IPF 競賽平凳規範 ≥ 1.22 m × 29–32 cm × 42–45 cm 與 REP AB-3100 43 cm；單一機型未逐一校準）；預設站距 0.42× 身高、軀幹前傾 15°、前腳負重比例 70%（示範預設、未查證）。',
      '因後腳接觸點高於地面，成對水平力 H 會對重心平衡產生俯仰力矩，模型以外層迭代求姿勢與最佳 H 一致（容差 1e-4 N），摩擦上限 μ = 0.5（估計、未查證）。Helme 2022 實測 5RM 槓鈴版本前腳平均垂直份額約 84.4%，僅作報告與驗證比對，未用來設預設值。',
    ],
    refs: ['helme2022', 'arakawa2023', 'mausehund2019', 'ipf_rules', 'rep_ab3100'],
  },
  'db-static-lunge': {
    assumptions: [
      '雙側分腿求解：右腿＝前腿、左腿＝後腿，雙腳固定於原地上下蹲起；準靜態模型不含行走、前跨或反向弓步的減速／推蹬加速度。',
      '雙手各持同重啞鈴（預設每顆 14 kg，共 28 kg）、前後站距 0.46× 身高（長於槓鈴分腿蹲的 0.38×）、軀幹前傾 10°、前腳負重比例 70%，均為教學示範預設（未查證）。',
      '接觸力、摩擦錐上限 μ = 0.5（未查證）與成對水平力 H 最小努力封閉同槓鈴分腿蹲；與槓鈴分腿蹲的差異主要在於站距較長與負重改由雙手垂握於體側。',
    ],
    refs: ['song2023'],
    trendNote: '固定位置弓步為準靜態較長站距啞鈴變式，尚無同負重同條件獨立實測；步長方向參考 Song 2023 分腿蹲研究。',
  },
  'skull-crusher': { assumptions: ['平凳仰臥，EZ 槓由雙手共握；上臂後傾 10°、底點屈肘 110°、總重 20 kg 為教練示範假設。', '凳面支撐軀幹，不求手部與凳面的接觸力偶；三頭肌分配為模型估計。'], refs: [], noStudy: true },
  'db-overhead-ext': { assumptions: ['雙手握同一顆 14 kg 啞鈴，各側承擔一半；坐姿椅背、上臂位置與肩胛角為示範假設。', 'Maeo 等比較過頭與中立肩位的訓練適應，沒有提供本模型的三維力矩或動作軌跡。'], refs: ['maeo2023triceps', 'rep_ab3100'] },
  'cable-overhead-ext': { assumptions: ['背對低滑輪，前後腳以左右對稱等效支撐面近似；出繩口高 48 cm、距身體 85 cm 與配重 25 kg 為未查證示範值。', '2:1 滑輪比有同類可調滑輪柱原廠規格支持；繩索方向按握點與出繩口即時計算。'], refs: ['maeo2023triceps', 'lifefitness_crossover'] },
  'preacher-curl': { assumptions: ['EZ 槓總重 16 kg、斜墊 55° 與接觸點位於上臂長度 63% 處，均為示範假設，未查得對應原廠尺寸。', '墊面向上反力由肩部矢狀面力矩平衡求得，座位承受剩餘合力；不含墊子摩擦或真實壓力分布。2026 年訓練研究使用啞鈴，並非本動作的 EZ 槓。'], refs: ['kobayashi2026curl'] },
  'incline-db-curl': { assumptions: ['上斜凳 55°、每顆啞鈴 10 kg 為教練示範值；原廠可調凳提供 45° 與 60° 檔位，模型用連續角。', '雙臂自然垂於後傾軀幹後方；肘屈與肌肉長度為模型代理。'], refs: ['kobayashi2026curl', 'rep_ab3100'] },
  'db-front-raise': { assumptions: ['兩手各持 6 kg 啞鈴，固定微彎肘 20°，於身前舉至 90°；負重與角度是教練示範值。', '每幀站姿求系統壓力中心於足中段；肌肉活化為模型估計。'], refs: [], noStudy: true },
  'db-pullover': { assumptions: ['平凳仰躺，兩手握一顆 12 kg 啞鈴，肘微彎 18°，手移到頭後約 80°；均為教練選定的可控制示範值。', '只有右側肩肘與上肢重量納入力矩；胸椎、肋骨與雙手握持力偶未分段。'], refs: [], noStudy: true },
  'chest-supported-row': { assumptions: ['胸口貼上斜凳，單手各持 16 kg 啞鈴；35° 凳角與接觸點是示範值。原廠可調凳提供 30°／45° 檔位。', '胸墊反力沿墊面法線，由髖部矢狀面平衡求得，座位承受剩餘合力；未計摩擦或真實壓力分布。'], refs: ['rep_ab3100'] },
  'cable-pull-through': { assumptions: ['背對低滑輪，出繩口高 28 cm、距足中段約 1 m、35 kg 配重均為未查證示範值。', '繩索通過腿間，髖鉸鏈下放約 55°；雙手透過同一繩把承重，前後腳與摩擦未個別分解。'], refs: ['lifefitness_crossover'] },
  pushup: {
    assumptions: [
      '掌根與腳尖為兩個支撐點，依身體各節段重量與可選負重背心求垂直反力；假設沒有水平外力，兩處水平反力為零，因此不需摩擦。左右各自承擔一半，不允許手掌透過剛體槓互推。',
      'Suprak 等人 2013 年傳統伏地挺身以手略寬於肩、手在肩部附近、最低點胸中段輕觸 10 cm 木塊；本模型參照此姿勢描述。預設手掌在撐起時肩關節後方 6 cm，使最低點前臂於側視約偏離垂直 8°；此 6 cm 與前臂角度是模型幾何假設，不是文獻量測值。',
      '軀幹與腿近乎一直線，骨盆可上下微調 4 cm；腳或手墊高 20 cm、撐起與下放時肩部高於支撐面 58／27 cm、腕關節中心高於支撐面 8 cm，均為示範幾何假設。手位參數以撐起時的實際肩關節中心為零點。',
      '只分析肩、肘及肩胛力矩；不含肱骨內外旋自由度。肌肉活化為模型估計，不能直接當作 EMG。',
    ], refs: ['suprak2011', 'suprak2013', 'cogley2005'],
  },
  'pushup-feet': { assumptions: ['腳尖墊高 20 cm，沿用伏地挺身的手位、雙點垂直反力與零水平摩擦假設；墊高高度與所得前臂角度均未由文獻校準。'], refs: ['suprak2011', 'suprak2013', 'cogley2005'] },
  'pushup-hands': { assumptions: ['手掌墊高 20 cm，沿用伏地挺身的手位、雙點垂直反力與零水平摩擦假設；墊高高度與所得前臂角度均未由文獻校準。'], refs: ['suprak2011', 'suprak2013', 'cogley2005'] },
  dips: {
    assumptions: [
      '雙手各握獨立平行槓，手部垂直反力合計承擔全身與腰掛負重；每幀水平調整身體位置，使含彎腿的質心投影落在握點支撐線。假設無水平外力，槓面無須摩擦，兩手不能透過剛體橫桿互推。',
      '槓高 1.18 m、腿於身後彎曲與下放路徑為示範幾何假設；只分析肩、肘、肩胛力矩，不含肱骨內外旋自由度。',
    ], refs: ['mckenzie2022', 'mckenzie2022fatigue'], trendNote: '現有文獻量得雙槓軀幹角及胸、三頭肌電，未比較直立與前傾雙槓撐體。',
  },
  'dips-upright': { assumptions: ['軀幹前傾設為 0°，雙槓支撐、腿部重心平衡與示範幾何同雙槓撐體。'], refs: ['mckenzie2022', 'mckenzie2022fatigue'], trendNote: '未查到同負重下直立與前傾雙槓撐體的直接 EMG 比較。' },
  pullup: {
    assumptions: [
      '雙手握固定剛體單槓，手部向上反力等於全身與腰掛負重；每幀調整身體前後位置使質心落在握點支撐線。左右各承擔一半，允許兩手沿單槓互推／互拉以減少肩肘橫向力矩（上限為單手反力一半）。',
      '槓高 2.35 m 為未查證示範值；依臂長與握距求伸直懸垂起點，彎腿距離按腿長縮放。矮身材可踩踏台上槓，動作中腳離台，踏台不計支撐；只分析肩、肘、肩胛力矩，不含肱骨內外旋自由度。',
    ], refs: ['dickie2017'], trendNote: 'Dickie 等人的正握與反握比較未發現背闊肌或二頭肌全行程峰值的明確差異；不加該方向的趨勢。',
  },
  'pullup-wide': { assumptions: ['正握寬距 1.8× 肩寬；固定槓與手部支撐平衡假設同一般引體向上。'], refs: ['dickie2017'] },
  chinup: { assumptions: ['反握 1.1× 肩寬；固定槓與手部支撐平衡假設同一般引體向上。'], refs: ['dickie2017'] },
  'assist-pullup': {
    assumptions: ['雙膝跪在機台墊上，膝墊向上推力等於所選輔助公斤數乘重力加速度；手部反力等於全身重量減膝墊推力。每幀以身體重量、腰掛負重與膝墊力求重心落在手部支撐線；機台柱高與墊尺寸為未查證估計。', 'PWR Play 輔助引體站有折疊踏台；模型用其上槓後離台的方式求解，不假定踏台高度，也不把踏台反力算進動作。其餘握槓與肩肘肩胛分析同引體向上。'], refs: ['dickie2017', 'lifefitness_pwrplay'], trendNote: '輔助重量的單調檢查為模型內部物理檢查，未找到直接比較各配重輔助引體機全身 EMG 的研究。',
  },
  'assist-chinup': { assumptions: ['反握 1.1× 肩寬、膝墊向上輔助；其餘支撐平衡同輔助引體機。'], refs: ['dickie2017'] },
  'squat-high': {
    assumptions: [
      '站姿動作：每幀求解軀幹前傾角，使系統總重心（含實際三維手臂位置與槓鈴）維持在腳掌中段上方。',
      '預設主導 dom=0.30、站距偏移斜率 0.47、小腿角行程指數 0.83，依 Demers 等 2018 赤足、持輕木桿的無負重背蹲圖 1，在股骨 20°／40°／60° 六個踝背屈圖讀點等權擬合；圖讀約 ±1–2°。原文大轉子間寬與腳跟外側站距，暫用模型髖中心寬與踝中心距代理，換算未校驗；轉用負重亦為外推。小腿策略端點 40°／16°、大腿端點 70°／118° 仍是未實測的示範範圍。Zawadka 等 2020 的踝角峰值時間只作定性核對，未換算為模型股骨角進度。',
      '校準站距代理只落在 stance≈0.024／0.238；預設 stance=0.3 的 dom=0.30 是外推。若大轉子間寬假設為 32 cm（僅示意估計，非實測），兩點會移到 stance≈0.52／0.90，預設 dom 可能更低。兩站距圖讀差僅 0.8–1.5°，與 ±1–2° 讀圖誤差相近；三參數可辨識性弱，冪函數殘差仍有系統型態。校準前診斷已指出髖位太後、膝前移不足，參數種類及方向並非對測試組盲選。詳細限制見 docs/research/results/squat.md。',
      '寬站距（stance = 0.9）小腿最低點較窄站距（0.1）直立約 9.0°；Escamilla 2001 曾報寬窄差，但與 Demers 的無負重條件不同。固定腳掌中段重心與膝沿腳尖下，寬站距股骨矢狀投影縮短仍可能使模型軀幹較直立、髖伸力矩下降，與 Escamilla 2001 報告的方向矛盾；缺少髖外旋與臀大肌上束外展力臂。',
      '額狀面地面反作用力假設通過髖關節（外推膝蓋參數則額外施加橫向分力）；槓重 1.0× 體重為示範負重假設，僅分析下肢與腰椎自由度。',
      '鞋跟墊高以腳跟相對前腳掌的高度差（cm）表示；足底長 25 cm、踝高出足底 4.8 cm，前腳掌固定、腳跟旋起。腳掌角為 arcsin(高度/25 cm)，踝背屈量的是小腿相對腳掌，不是相對地面；壓力中心仍在地面鞋底接觸面。自由深蹲示範假設將足板角增量各半分給小腿前傾增加與踝背屈需求減少，沒有依驗證研究擬合個人策略。Lu 等 2022 的獨立試驗支持墊高鞋跟可降低踝背屈，但不能證明各半比例。',
    ],
    refs: ['demers2018', 'zawadka2020', 'gorsic2020', 'larsen2021', 'escamilla1998', 'escamilla2001_sq', 'escamilla2001_stance', 'escamilla2001_var', 'paoli2009', 'bryanton2012', 'kubo2019', 'illmeier2023', 'lu2022heel'],
  },
  'squat-low': {
    assumptions: [
      '低槓位置下移至三角肌後束（較高槓低 8 cm、靠後 3.5 cm），另加入原有下肢策略偏移 domShift=+0.08；此為跨研究差異的示範反推值，非直接量測的策略參數。小腿行程與站距斜率同高槓的 Demers 2018 校準，低槓外推未另實測。',
      '低槓的 +0.08 與小腿 40°／16° 端點均未被 Demers 六點校準；原研究無負重、赤足、持輕木桿，轉用 1.0 倍體重負重及低槓均屬外推。站距標記換算與參數可辨識性限制同高槓；Larsen 低槓寬站軀幹比對轉為失敗。詳細結果見 docs/research/results/squat.md。',
      '站姿總重心（含實際三維手臂位置）維持在腳掌中段上方；站距小腿角項與額狀面地面反作用力假設同高槓深蹲。',
      '槓重為 1.0× 體重示範假設，與高槓同負重下比較力臂差異。',
      '鞋跟墊高的足板、踝角與地面接觸假設同高槓深蹲。',
    ],
    refs: ['demers2018', 'larsen2021', 'glassbrook2017', 'glassbrook2019', 'murawa2020', 'vandentillaar2020', 'illmeier2023', 'escamilla2001_stance', 'lu2022heel'],
  },
  'front-squat': {
    assumptions: [
      '前槓架在三角肌前束上方（軀幹軸前方 11 cm），另加入原有下肢策略偏移 domShift=−0.08；此為跨研究差異的示範反推值，非直接量測的策略參數。小腿行程與站距斜率同高槓的 Demers 2018 校準，前槓外推未另實測。',
      '前蹲的 −0.08 與小腿 40°／16° 端點均未被 Demers 六點校準；轉用 1.0 倍體重負重是外推。趨勢檢查的最低點軀幹角 25.4°，但 Goršič 定點模型 27.8° 對研究 40.6° 失敗，姿勢可疑偏直立；兩者取樣條件不同。站距標記換算與參數可辨識性限制同高槓。詳細結果見 docs/research/results/squat.md。',
      '站姿總重心以實際三維手臂（前架式前伸手肘）位置計入平衡，維持在腳掌中段上方；站距小腿角項與額狀面反作用力假設同背蹲。',
      '槓重採相同 1.0× 體重示範假設，以比較相同絕對負重下的關節力矩（Krzyszkowski & Kipp 2020）。',
      '鞋跟墊高的足板、踝角與地面接觸假設同高槓深蹲。',
    ],
    refs: ['demers2018', 'gorsic2020', 'gullett2009', 'yavuz2015', 'krzyszkowski2020', 'illmeier2023', 'russell1989', 'escamilla2001_stance', 'lu2022heel'],
  },
  'goblet-squat': {
    assumptions: [
      '小腿行程與站距斜率沿用 Demers 2018 無負重背蹲校準，轉用高腳杯為外推；前側負重偏移 domShift=−0.08。預設 dom=0.25 是示範選擇，較背蹲校準預設 0.30 稍偏膝主導；每幀求解軀幹前傾角，使總重心維持在腳掌中段上方。',
      '高腳杯的 −0.08、小腿 40°／16° 端點及 20 kg 啞鈴姿勢均無獨立校準；Demers 的站距標記換算與三參數可辨識性限制仍適用。詳細結果見 docs/research/results/squat.md。',
      '單顆啞鈴垂直捧於胸骨前方（距軀幹軸 22 cm、沿軀幹 40 cm），雙手共同承托（右半身承擔一半重量），僅分析下肢與腰椎自由度。',
      '啞鈴尺寸與預設單顆 20 kg 為假設。',
      '鞋跟墊高沿用自由深蹲的足板、踝角、地面接觸與小腿前傾分配假設；Lu 等的槓鈴深蹲研究未直接驗證高腳杯深蹲。',
    ],
    refs: ['demers2018', 'collins2021', 'gullett2009', 'yavuz2015', 'krzyszkowski2020', 'lu2022heel'],
  },
  'smith-squat': {
    assumptions: [
      '雙接觸點反作用力（腳底＋滑軌法向反作用力），假設線性軸承滑軌無摩擦（μ = 0）且可推可拉。',
      '預設 HSSMV 垂直軌道與 13.6 kg 起始阻力；可選 HSSM 的 ±7°。75 kg 身材另配示範掛片 53.9 kg，合計 67.5 kg（0.9× 體重）；掛片量仍為假設。',
      '腳底壓力中心由「用力點」參數決定，重心不必落在腳掌正上方。',
      '鞋跟墊高採相同的 25 cm 足底傾斜幾何；腳與槓受滑軌約束，由幾何求小腿角，不另套用自由深蹲的各半策略；壓力中心在 y=0 的外鞋底接觸面。',
      '腳在槓前方預設 2 cm 為示範幾何，未找到可通用的史密斯腳位距離常模。預設踝背屈峰值約 37.9°，接近 Baumbach 等 2014 屈膝負重量測平均 39°；該研究不是史密斯深蹲研究。',
    ],
    refs: ['schwanbeck2009', 'lifefitness_smith_vertical', 'lifefitness_smith', 'lu2022heel', 'baumbach2014'],
  },
  'leg-press': {
    assumptions: [
      '坐姿器械：椅背與座墊承擔身體重量，不算地面反作用力。',
      '滑台只沿 45° 軌道方向出力；預設導軌摩擦 μ = 0 為準靜態參考（sin 45°），設定 μ 時代表向心階段的上限（sinθ + μcosθ），離心時為 sinθ − μcosθ。',
      '預設 GS-45LP 原廠空滑台實體質量 50 kg、45° 軌道；示範掛片 1.8× 體重、導軌摩擦係數範圍（0–0.15）與椅背角度範圍仍未查證。',
      '踏板高低預設 0.52、深度 0.25 為中間示範幾何，非研究指定的標準腳位。預設髖屈峰值約 135.3°、踝背屈約 38.0°。Da Silva 等 2008 支持高低腳位改變肌群參與；Martín-Fuentes 等 2022 比較站距與腳尖角，未見受測肌群肌電顯著差異。兩者都不能指定中間腳位；Baumbach 等 2014 的屈膝負重踝角亦非腿推安全線。',
    ],
    refs: ['titanium_legpress', 'escamilla1998', 'escamilla2001_var', 'dasilva2008', 'martinfuentes2022lp', 'baumbach2014'],
  },
  deadlift: {
    assumptions: [
      '槓沿腳掌中段垂直移動；槓貼近身體時，假設小腿／大腿可向前頂住槓身減少手臂前拉需求。',
      '站姿地面反作用力維持系統平衡；示範負重 1.2× 體重為假設。',
    ],
    refs: ['cholewicki1991', 'escamilla2000', 'escamilla2002', 'martinfuentes2020'],
  },
  'deficit-dl': {
    assumptions: [
      '站在墊高台上使起始踝、膝、髖屈曲增加；其餘接觸與力學假設同傳統硬舉。',
      '目前尚無同儕審查期刊全文直接比較赤字／傳統／墊高硬舉，文獻比對僅採研討會摘要初步證據。',
    ],
    refs: ['rogacion2024', 'martinfuentes2020'],
  },
  'block-pull': {
    assumptions: [
      '槓片架在墊塊上縮短起始行程；其餘接觸與力學假設同傳統硬舉。',
      '目前尚無同儕審查期刊全文直接比較赤字／傳統／墊高硬舉，文獻比對僅採研討會摘要初步證據。',
    ],
    refs: ['rogacion2024', 'martinfuentes2020'],
  },
  sumo: {
    assumptions: [
      '寬站距與腳尖外轉 40° 縮短槓與髖水平距離並使軀幹更直立；其餘力學假設同傳統硬舉。',
      '與傳統硬舉採相同 1.2× 體重示範負重進行比較。',
    ],
    refs: ['escamilla2000', 'escamilla2002', 'cholewicki1991'],
  },
  rdl: {
    assumptions: [
      '膝彎曲角全程固定，以髖鉸鏈為主；槓貼近腿部時假設腿前緣可提供水平接觸反力。',
      '示範負重 0.9× 體重為假設。',
    ],
    refs: ['mcallister2014', 'martinfuentes2020', 'lyons2026'],
    trendNote: 'RDL 與傳統硬舉的股四頭肌活動、膝角有方向差異；18° 屈膝角仍為示範值，沒有可移植的標準。',
  },
  'good-morning': {
    assumptions: [
      '槓扛在上背，膝彎曲固定後以髖後推維持系統重心在腳掌中段上方。',
      '示範負重 0.45× 體重為假設；膝彎曲對膕繩肌長度之比較屬幾何推論。',
    ],
    refs: ['vigotsky2015', 'mcallister2014'],
  },
  'hip-thrust': {
    assumptions: [
      '雙接觸點反作用力（腳底＋臥推椅上背肩胛下角支撐），假設椅墊摩擦係數 μ = 0.5（無出處假設），水平力優先由背部摩擦承擔。',
      '槓重設為 1.7× 體重（參考 Contreras et al. 2015 之 10RM 臀推／背蹲比 ≈ 1.64×〔非體重倍數〕與 Kennedy et al. 2024 之 5RM 1.71× 體重；註：兩篇負重數字未能從付費全文核對，係見作者公開摘錄／ResearchGate 摘要，採此值以反映臀推負重高於深蹲之實務比例），作用於骨盆區段；標準槓片半徑 22.5 cm 限制最低下放深度。',
    ],
    refs: ['contreras2015', 'krauseneto2020', 'collazogarcia2020', 'kennedy2024'],
  },
  'glute-bridge': {
    assumptions: [
      '地板連續平面支撐模型：以肩線貼地（0.50 m）取代臥推椅支點，貼地之上半身與手臂重量由接觸區段正下方地板直接承載，其餘橋式反力集中於離地前緣並以軟最小（0.03 m）平滑過渡至 L5；上胸椎貼地段（floorFlat = 0.16 m）與軟組織／地墊厚度（floorPad = 0.04 m）為解剖估計，地板摩擦係數 μ = 0.5 為無出處假設。',
      '骨盆高於肩（psi < 0）時由雙手扶穩，使槓維持在髖屈褶皺處而不往腹部滑落。',
      '槓重設為 1.83× 體重（參考 Kennedy et al. 2024 之 5RM 1.83× 體重；註：負重數字未能從付費全文核對，係見 ResearchGate 摘要與同團隊論文，採此值以反映臀橋短行程可承載較高負荷之實務排序）。',
    ],
    refs: ['kennedy2024', 'contreras2015'],
  },
  bench: {
    assumptions: [
      '仰臥於臥推椅（不算地面反作用力），僅分析肩屈伸、肩水平內收與肘伸展。',
      '模型不含肱骨內外旋自由度（旋轉肌袖以水平內收軸近似）；示範負重 0.8× 體重為假設。',
    ],
    refs: ['lehman2005', 'saeterbakken2017', 'rodriguezridao2020', 'ferrimarini2022'],
  },
  'incline-bench': {
    assumptions: [
      '椅背上斜 30°（整組軀幹與觸胸座標隨椅背旋轉），不算地面反作用力。',
      '已知限制：上斜臥推前臂會偏離垂直約 20°；不含肱骨內外旋自由度。',
    ],
    refs: ['lauver2016', 'rodriguezridao2020'],
  },
  'cg-bench': {
    assumptions: [
      '窄握（1.0× 肩寬）與較小手肘外開角（32°），僅分析肩屈伸、肩水平內收與肘伸展。',
      '已知限制：窄握時模型胸大肌估計偏低；不含肱骨內外旋自由度。',
    ],
    refs: ['lehman2005', 'saeterbakken2017'],
  },
  'floor-press': {
    assumptions: [
      '背平貼地面不拱背，行程下放到上臂肘關節碰地（離地 4.5 cm）即止擋。',
      '目前未找到動態地板臥推與平板臥推之同儕審查 EMG 或逆動力學對照全文（僅查得等長測試研究）。',
    ],
    refs: ['floorpress2026'],
    noStudy: true,
    trendNote: '尚無直接比較動態地板臥推與平板臥推之同儕審查肌電／逆動力學研究。',
  },
  'db-bench': {
    assumptions: [
      '仰臥於平板臥推椅（不算地面反作用力），兩手各自獨立承重（無剛體槓互推），僅分析肩屈伸、肩水平內收與肘伸展。',
      '手部路徑假設：下放時雙手依手肘外展角落在胸兩側並可低於胸面，推起時向肩膀上方微內聚（頂點間距 36 cm）；對握與正握僅改變握把方向與微調底端手距，模型不含肱骨內外旋自由度。',
      '握把尺寸採 REP Hex KG 7.5–22.5 kg 段：長 13.2 cm、直徑 34 mm；片頭尺寸及預設每顆 22 kg（雙手 44 kg）仍為示範假設。',
    ],
    refs: ['rep_hex', 'saeterbakken2011', 'welsch2005', 'farias2017', 'rodriguezridao2020'],
  },
  'db-bench-incline': {
    assumptions: [
      '仰臥於上斜 30° 臥推椅（不算地面反作用力），兩手各自獨立承重（無剛體槓互推），僅分析肩屈伸、肩水平內收與肘伸展。',
      '手部路徑假設與平板啞鈴臥推相同並隨椅背旋轉 30°；不含肱骨內外旋自由度。',
      '啞鈴尺寸與預設每顆 22 kg（雙手 44 kg）為假設。',
    ],
    refs: ['lauver2016', 'rodriguezridao2020', 'saeterbakken2011', 'farias2017'],
  },
  'db-press': {
    assumptions: [
      '坐姿背靠微後傾 8°（82°）椅背（座高 50 cm），椅墊與椅背承擔身體重量，不算地面反作用力；兩手各自獨立承重（無剛體槓互推）。',
      '手部路徑假設：下放時手肘位於肩胛／前移平面且前臂接近垂直，推起時沿微內聚弧線推至肩膀上方（頂點間距 36 cm）；正握與對握改變握把方向與微調底端手距，模型不含肱骨內外旋自由度。',
      '啞鈴尺寸與預設每顆 14 kg（雙手 28 kg）為假設。',
    ],
    refs: ['saeterbakken2013'],
    trendNote: 'Saeterbakken & Fimland 2013 (PMID 23096062) 比較站姿／坐姿 × 槓鈴／啞鈴肩推，本模型目前僅有站姿槓鈴與坐姿啞鈴、無法對齊同姿勢或同器材比較，故未列入自動化趨勢比對。',
  },
  'chest-press': {
    assumptions: [
      '坐姿器械：椅背承擔身體重量，不算地面反作用力；僅分析肩屈伸、肩水平內收與肘伸展。',
      '直線軌跡沿固定前方出力；內聚弧線假設推直時雙手寬度收攏至起始 72%（對應商用內聚胸推機運動學概念，尚未查得直接 EMG 對照論文）。',
      '機械止擋限制手肘不穿透椅背（肩後方 8.5 cm）；示範配重 0.9× 體重為假設。',
    ],
    refs: ['schick2010', 'saeterbakken2011', 'lifefitness_chestpress'],
    trendNote: '直接比較坐姿胸推機（含內聚 vs 直線）之同儕審查研究較稀缺，主要參考固定軌跡胸推與自由臥推研究，尚未列入自動趨勢比對。',
  },
  'pec-deck': {
    assumptions: [
      '坐姿器械：椅背承擔身體重量與肩胛穩定反力，不算地面反作用力；分析肩三維自由度（shFwd、shSide、shRot）與肘屈伸。',
      '機械臂繞位於肩關節正上方附近的垂直軸轉動，阻力方向為機械臂水平圓弧切線（反於水平內收）。',
      '握把式（手臂微彎）施力點在手掌，需屈肘肌等長維持肘角；前臂墊式（屈肘 90°）施力點在前臂中段且垂直於屈肘平面，幾乎無屈肘力矩需求但產生肩內旋力矩需求。',
      '機械臂半徑（握把 54 cm／前臂墊 29 cm）、等效凸輪基準力臂（22 cm）、溫和鐘型凸輪曲線表與預設配重（45 kg）皆為假設（未查得單一商用機台實測凸輪表）。',
    ],
    refs: ['rochajunior2007', 'welsch2005', 'solstad2020', 'ackland2008'],
  },
  'reverse-deck': {
    assumptions: [
      '面向胸墊坐姿，雙側握把各沿水平圓弧向外打開；胸墊承受握把向前的水平合力，座墊承受垂直重量。',
      '握把半徑 52 cm、等效凸輪力臂 22 cm、預設配重 40 kg 與胸墊位置都是未查證假設；後三角與肩胛肌順位為模型估計，沒有直接機型測力。',
    ],
    refs: ['ackland2008'],
    trendNote: '未查證同機型的反向蝴蝶機軌跡、凸輪與後三角肌電對照。',
  },
  'db-reverse-fly': {
    assumptions: [
      '俯身站姿（預設前傾 65°、膝微彎 22°），兩手各持獨立啞鈴（無剛體槓互推），每幀維持系統總重心在腳掌中段上方。',
      '手部路徑假設：手臂在世界 XY 平面由胸前下方（外展 8°）水平外展至 86°，手肘維持固定微彎角度、對握（掌心相對→朝下）；模型不含肱骨內外旋自由度。',
      '啞鈴尺寸與預設每顆 6 kg 為假設。',
    ],
    refs: ['schoenfeld2013', 'franke2015', 'ackland2008'],
  },
  'back-extension': {
    assumptions: [
      '45° 羅馬椅以大腿墊向上、腳踝墊向下的雙接觸力維持準靜態平衡；髖與軀幹共用單一剛體軀幹近似。',
      '髖高 92 cm、踝墊位置、胸前槓片 10 kg 及墊高調整均為未查證假設。墊高只影響畫面與肌肉操作長度，不改變髖／腰背力矩分配；圓背僅以整段軀幹角度及肌肉長度代理，未逐節模擬腰椎，不能用來推算髖與腰背之間的真實負荷轉移。',
      '若腳踝墊所需反力方向超出單向接觸假設，模型會將反力截為零並顯示支撐力矩未平衡警告。',
    ],
    refs: ['andersen2021_backext'],
    trendNote: '已有羅馬椅與其他髖伸動作肌電比較；墊高與圓背的定量影響尚無直接可用對照。',
  },
  'hack-squat': {
    assumptions: [
      '背墊沿假設 45° 軌道滑動，肩墊承擔滑台與掛片；軌道法向反作用力與傾斜腳踏板壓力中心共同平衡。腳底反力的額狀面分量按站姿共用幾何設定，使力線通過髖關節，並非實測踏板剪力。',
      '滑軌 45°、腳板 12°、總配重 80 kg、軌道長 185 cm 與機架寬度都是未查證假設；忽略滑軌摩擦。',
    ],
    refs: ['escamilla1998'],
    trendNote: 'Escamilla 1998 提供深蹲與腿推比較，並非本哈克深蹲機的直接量測。',
  },
  'hip-thrust-machine': {
    assumptions: [
      '腰帶等效阻力 90 kg 垂直作用在骨盆；上背與腳底沿用臀推兩接點反力及椅墊摩擦 μ = 0.5。',
      'Hammer Strength 原廠證實雙圈腰帶與半圓背墊；背墊接觸座標、腰帶力線及實際槓桿比未查證。',
    ], refs: ['hs_glutedrive', 'contreras2015'],
    trendNote: '臀推研究並非此腰帶機的同條件量測。',
  },
  'belt-squat': {
    assumptions: [
      '獨立姿勢以明確技術參數「軀幹前傾」（0–45°，預設 15° 為教練原則／未有出處，隨深度線性前傾 phi = torso·e）控制上半身，小腿前傾在踝活動度上限（45°，受個人踝背屈上限約束）內依「人＋骨盆下 12 cm 腰帶負重」足中段平衡求出；仍達不到足中段時依實際壓力中心 pose.cop 顯示偏移與達到足中段所需的扶手垂直力（預設 1.75 m 有 25/41 點偏離足中段 > 1 cm、其中 10 點略超出腳跟 0.9 cm，一超出腳掌邊界即立即警告）。',
      '扶手輔助（雙手合計）預設 0 kg（只扶不出力）；大於 0 時手力固定為設定值（上限總重 50%，超限截斷並提示），當已知外力併入全身平衡，只用雙腳求壓力中心且不改動手力湊平衡；未計入水平拉扶手力。',
      'Hammer Strength 原廠提供四掛點起始阻力 28–34 kg；腰帶垂直向下力線、預設 60 kg、掛點槓桿比 1:1 及扶手座標均未查證。',
    ], refs: ['hs_beltsquat', 'joseph2020', 'layer2018', 'escamilla2001_var'],
    trendNote: 'Joseph 2020 與 Layer 2018 顯示腰帶深蹲較背蹲顯著降低下背力矩與腰背、核心、臀大肌（峰值 −32%）、臀中肌（峰值 −55%）肌電，股四頭肌活化相近；均未規定軀幹前傾角，亦非本特定機台力矩校準。',
  },
  'pendulum-squat': {
    assumptions: [
      '骨盆沿後側轉軸（半徑 1.40 m）單圓弧移動，背墊與肩墊隨擺臂轉動；聯立滿足「人體靜力平衡」與「背墊法向＋肩墊切線對轉軸力矩 = 阻力曲線力矩」，並以 solveContacts 校驗單向只受壓背墊與斜足板（5°、μ = 0.5）平衡。',
      '阻力曲線隨擺角上重下輕（以該次 e = 0 擺角歸一化，任何身材與站距頂端皆等於設定等效阻力、底端遞減，形狀依原廠定性描述、逐點值未查證）；Life Fitness 專利 WO2026072887A3 僅定性描述連桿與可動背墊，轉軸座標、半徑、足板角及掛片槓桿比未查證。',
    ], refs: ['hs_pendulum', 'wo2026072887', 'escamilla2001_var'],
    trendNote: 'Pendulum-X 的複合連桿與單圓弧模型幾何不同；目前沒有同機力矩驗證。',
  },
  'horizontal-leg-press': {
    assumptions: [
      '坐姿背墊承重，兩腿推水平移動踏板；踏板對每隻腳的反作用力取 90 kg 等效總阻力的一半。',
      'Life Fitness 坐姿腿推原廠頁列有 201×114×164 cm 外廓及 167 kg 標準配重；純水平軌跡、座椅角 25°、力線、滑輪比及示範 90 kg 實感阻力未查證，並非該機型校準。',
    ], refs: ['lf_seatedpress', 'escamilla2001_var'],
    trendNote: '腿推研究涉及不同軌道與負重，不能直接驗證此水平等效阻力。',
  },
  'chest-supported-row-machine': {
    assumptions: [
      '胸口貼靠墊、臀部坐穩；固定握把往前提供阻力，胸墊沿法向只受壓，座位補足合力。',
      'Hammer Strength 原廠有可調座椅、胸墊與左右獨立機械臂；模型 35° 胸墊、臂長適配的水平握把路徑、45 kg 雙手等效阻力和 1:1 槓桿比均未查證。',
    ], refs: ['lf_row', 'fenwick2009'],
    trendNote: '划船文獻不是此固定握把機的同條件量測。',
  },
  't-bar-row': {
    assumptions: [
      '地雷管轉軸固定在地面，握把中心繞固定半徑 1.61 m 運動；模型將掛片重量換成手部等效垂直力。',
      'Rogue 原廠證實 T 槓踏台與需固定的地雷管；轉軸前後距離預設 1.45 m，高身材按站位調整，掛片到握把槓桿比 1.05、預設 45 kg 均未查證。',
    ], refs: ['rogue_indytbar', 'fenwick2009'],
    trendNote: '既有槓鈴划船研究不能驗證地雷管轉軸反力。',
  },
  'machine-press': {
    assumptions: [
      '坐姿背靠椅背，雙手握把沿固定的上推軌跡移動；座墊與靠背承擔身體重量。',
      '握把行程 47 cm、預設軌跡向前 8°、配重 40 kg、轉軸與座椅尺寸都是未查證假設；正握／中立握只改握把方向，模型沒有肱骨內外旋自由度。',
    ],
    refs: ['saeterbakken2013'],
    trendNote: 'Saeterbakken 2013 比較肩推姿勢及負重型式，沒有驗證此固定軌跡器械。',
  },
  'calf-raise-standing': {
    assumptions: [
      '站姿膝近伸直，前腳掌固定在 13 cm 台階；腳跟下放與踮起繞前腳掌轉動，肩墊向下施加負重。',
      '肩墊配重 60 kg、台階高度與行程角度為未查證假設；腓腸肌與比目魚肌的模型活化不可直接視為 EMG。',
    ],
    refs: ['kinoshita2023_calf', 'paz2021_calf'],
  },
  'calf-raise-seated': {
    assumptions: [
      '坐姿膝約 90°，前腳掌踩台階，膝上墊負重由前腳掌反力支撐；座墊承擔軀幹重量。',
      '膝墊配重 45 kg、台階尺寸與行程角度為未查證假設；Kinoshita 2023 比較的是 12 週肌肥大，不能當作即時肌電順位。',
    ],
    refs: ['kinoshita2023_calf', 'paz2021_calf'],
  },
  'hip-abduction': {
    assumptions: [
      '坐姿大腿在水平面外展，以膝外側墊阻力沿左右方向施力；椅墊承擔身體重量。',
      '槓桿半徑 35 cm、等效凸輪力臂 22 cm、配重 35 kg 均為未查證假設；模型沒有臀大肌上束獨立肌束，前傾趨勢未驗證。',
    ],
    refs: ['paz2022_hipabd'],
  },
  'hip-adduction': {
    assumptions: [
      '坐姿大腿在水平面內收，以膝內側墊阻力沿左右方向施力；椅墊承擔身體重量。',
      '槓桿半徑 35 cm、等效凸輪力臂 22 cm、配重 35 kg 均為未查證假設；目前未查證本機型的內收肌束肌電對照。',
    ],
    refs: [], noStudy: true,
  },
  'cable-fly-high': {
    assumptions: [
      '站姿雙側獨立滑輪（高位滑輪 192 cm，左右柱距 260 cm），每手各握獨立把手連向同側滑輪，不套用剛體握把互推。',
      '兩側鋼索的左右分量（X）對稱相消；前後與上下分量（Y、Z）計入站姿重心與壓力中心平衡。預設前後腳各偏離原站位 10 cm 作視覺示意，僅以兩腳外緣作等效支撐面；力學仍是左右對稱半身與鏡像，不能求出前後腳各自反力。前後腳選擇為教練共識，錯開距離未查證。',
      '手肘維持固定微彎角並對齊鋼索力線平面（S–手–滑輪共面）；LCM-CC 原廠滑輪比 2:1、機架總高 239 cm，單側示範配重 18 kg（實感單手 9 kg）與柱距仍為假設。',
      '目前缺乏直接於同儕審查期刊比較高／中／低三檔動態滑輪夾胸之 EMG 全文，高位偏中下胸、低位偏上胸之趨勢主要依據斜向水平內收等長 EMG（Lee 2019）、肩關節力臂（Ackland 2008）與臥推傾角研究（Rodríguez-Ridao 2020）間接支持。',
    ],
    refs: ['lee2019', 'ackland2008', 'rodriguezridao2020', 'signorile2017', 'lifefitness_crossover'],
  },
  'cable-fly-mid': {
    assumptions: [
      '站姿雙側獨立滑輪（中位滑輪 134 cm，與肩約同高；左右柱距 260 cm），每手各握獨立把手，不套用剛體握把互推。',
      '兩側鋼索左右分量相消，前後分量影響壓力中心；預設前後腳，等效支撐面與左右對稱力學限制同高位夾胸。',
      'LCM-CC 滑輪比 2:1、機架總高 239 cm；單側示範配重 18 kg（實感單手 9 kg）與柱距仍為假設。',
    ],
    refs: ['lee2019', 'ackland2008', 'signorile2017', 'welsch2005', 'lifefitness_crossover'],
  },
  'cable-fly-low': {
    assumptions: [
      '站姿雙側獨立滑輪（低位滑輪 85 cm，髖部高度，由下往上斜向夾胸；左右柱距 260 cm），每手各握獨立把手，不套用剛體握把互推。',
      '兩側鋼索左右分量相消，向下與向後分量計入站姿重心平衡；預設前後腳，等效支撐面與左右對稱力學限制同高位夾胸。',
      'LCM-CC 滑輪比 2:1、機架總高 239 cm；單側示範配重 18 kg（實感單手 9 kg）與柱距仍為假設；低位往上斜向夾胸預期較偏上胸（鎖骨部）與前三角肌——此為依肌肉力臂方向的推論，尚無直接比較滑輪高低位的研究。',
    ],
    refs: ['lee2019', 'ackland2008', 'rodriguezridao2020', 'lauver2016', 'signorile2017', 'lifefitness_crossover'],
  },
  ohp: {
    assumptions: [
      '站姿每幀調整身體傾角維持重心在腳掌中段；槓經過臉部時自動繞過下巴。',
      '不含肱骨內外旋自由度；斜方肌下束於模型中僅當肩胛下壓肌；示範負重 0.5× 體重為假設。',
    ],
    refs: ['saeterbakken2013'],
    trendNote: '已有站姿／坐姿肩推肌電文獻參考，目前尚未列入自動化趨勢比對項目。',
  },
  row: {
    assumptions: [
      '站姿每幀維持系統重心在腳掌中段；正握時二頭肌屈肘效率調降（0.6× 偏好）由肱肌／肱橈肌多分擔。',
      '不含肱骨內外旋自由度；示範負重 0.7× 體重為假設。',
    ],
    refs: ['fenwick2009', 'ishida2007', 'saeterbakken2015', 'fischer2025'],
  },
  'row-sup': {
    assumptions: [
      '反握（旋後）時模型提高肱二頭肌偏好係數（1.6×）；其餘站姿平衡假設同正握槓鈴划船。',
      '目前未查得直接比較正握與反握槓鈴划船之期刊全文，反握偏向二頭肌屬解剖推論。',
    ],
    refs: ['kleiber2015', 'fenwick2009', 'ishida2007'],
    noStudy: true,
    trendNote: '尚無直接比較正握與反握槓鈴划船之同儕審查期刊全文（僅間接參考單關節屈肘握法研究）。',
  },
  'cable-row': {
    assumptions: [
      '坐姿器械（腳踩踏板），不算地面反作用力；鋼索張力沿握把中心指向低滑輪，出繩高 42 cm 是未查證示範值。',
      '雙手透過剛體握把可橫向互推／互拉（上限為單手拉力一半），以最小化肩肘總力矩。',
      '滑輪比 1:1（專用低拉機）或 2:1（多功能滑輪柱），實際手拉力＝配重片重量 ÷ 滑輪比；示範配重 56 kg 為假設。',
      '腳踏點距骨盆前方 74 cm、高 32 cm 與膝屈峰值 49.6° 為示範幾何，未找到器材通用腳踏與膝角常模。踝背屈峰值 37.8° 與屈膝負重常模 39° 同量級，但坐姿踏板不等同站姿負重測試；因此維持原預設。',
    ],
    refs: ['lehman2004', 'vasconcelos2023', 'padovan2025', 'fenwick2009', 'lifefitness_pwrplay', 'lifefitness_pulldown_row', 'baumbach2014'],
  },
  'cable-row-wide': {
    assumptions: [
      '坐姿器械，鋼索指向低滑輪（高 42 cm）；雙手透過寬握剛體橫桿可橫向互推／互拉。',
      '寬握正握時手肘外開角提高至 55° 且二頭肌偏好調降（0.6×）；滑輪比 1:1／2:1 與示範配重 56 kg 假設同窄握划船。',
      '腳踏與膝角幾何同窄握坐姿滑輪划船；未找到器材通用角度常模，維持原預設。',
    ],
    refs: ['vasconcelos2023', 'padovan2025', 'lehman2004', 'lifefitness_pwrplay', 'lifefitness_pulldown_row', 'baumbach2014'],
  },
  uprow: {
    assumptions: [
      '站姿垂手握剛體槓身，假設雙手可橫向互推／互拉使額狀面合力指向肩膀；槓貼近身體前緣不穿透軀幹。',
      '正握二頭肌偏好設為 0.6×；不含肱骨內外旋自由度；示範負重 0.35× 體重為假設。',
    ],
    refs: ['mcallister2013'],
  },
  pulldown: {
    assumptions: [
      '坐姿器械（大腿壓墊固定），不算地面反作用力；鋼索張力沿握把中心指向高滑輪。出繩高 235 cm 低於 HDU-DPR 的機架總高 244 cm，但精確出繩中心未查證。',
      '雙手透過剛體握把可橫向互推／互拉（上限為單手拉力一半）；正握二頭肌偏好設為 0.6×。',
      '滑輪比 1:1（專用下拉機）或 2:1（多功能滑輪柱），實際手拉力＝配重片重量 ÷ 滑輪比；示範配重 45 kg 為假設。',
    ],
    refs: ['signorile2002', 'lehman2004', 'lusk2010', 'andersen2014', 'buonsenso2025', 'lifefitness_pulldown', 'lifefitness_pulldown_row'],
  },
  'pulldown-sup': {
    assumptions: [
      '反握窄距（1.1× 肩寬）且提高二頭肌偏好係數（1.6×，屬模型調整假設）；高滑輪高 235 cm。',
      '雙手透過剛體握把互推／互拉、滑輪比 1:1／2:1 與示範配重 45 kg 假設同正握滑輪下拉。',
    ],
    refs: ['lusk2010', 'signorile2002', 'lehman2004', 'lifefitness_pulldown', 'lifefitness_pulldown_row'],
  },
  'leg-ext': {
    assumptions: [
      '坐姿單關節器械，僅分析膝伸力矩（髖角與踝角僅影響雙關節股直肌／腓腸肌長度）。',
      '凸輪曲線以「膝屈角度 → 相對力矩」表格內插：人體曲線中段點依 Marginson & Eston (2001) 等之等長測量（0° 與 115° 為外插）；商用微降／漸增凸輪僅端點比例依 Folland & Morris (2008) 8 台機極值（+2.5%～+22.2%、−20.5%～+37.6%），中間點為插值假設；無凸輪選項依小腿水平分量計算。',
      '座椅幾何、墊子偏移與示範配重（1.2× 體重）為假設。',
    ],
    refs: ['escamilla1998', 'folland2008', 'marginson2001', 'knapik1983', 'dacosta2026'],
  },
  'leg-curl': {
    assumptions: [
      '坐姿單關節器械，僅分析膝屈力矩；髖屈曲讓雙關節膕繩肌處於較長肌肉長度。',
      '凸輪曲線以「膝屈角度 → 相對力矩」表格內插：人體曲線趨勢與範圍依 Kulig (1984)、Onishi (2002)、Beyer (2019)，逐點為取中值；示意用上升型凸輪為假設（非實測；Folland & Morris 2008 只量腿伸機）。已知限制：文獻指出曲線依坐姿／俯臥（髖角）而異，目前兩種姿勢共用同一表。',
      '座椅幾何與示範配重（0.45× 體重）為假設。',
    ],
    refs: ['maeo2021', 'mcallister2014', 'kulig1984', 'onishi2002', 'beyer2019'],
  },
  'lying-leg-curl': {
    assumptions: [
      '俯臥單關節器械，僅分析膝屈力矩；髖伸直使雙關節膕繩肌處於較短肌肉長度。',
      '凸輪曲線表（含已知限制：文獻指出曲線依坐姿／俯臥而異，目前兩種姿勢共用同一表）與示範配重（0.45× 體重）同坐姿腿彎舉。',
    ],
    refs: ['maeo2021', 'mcallister2014', 'kulig1984', 'onishi2002', 'beyer2019'],
  },
  pushdown: {
    assumptions: [
      '站姿滑輪動作，含地面反作用力與重心平衡；滑輪向上拉手時自動微增軀幹前傾維持小腿穩定。',
      '預設採前後腳站姿；前後腳僅用兩腳外緣作等效支撐範圍，不能推算左右腳分力。',
      '雙手透過剛體短槓可橫向互推／互拉；出繩高 192 cm，位於 LCM-CC 原廠滑車 17.8–193.0 cm 的可調範圍內；精確出繩中心仍未查證。',
      '滑輪比預設 2:1（多功能滑輪柱主流），可切 1:1；實際手拉力＝配重片重量 ÷ 滑輪比；示範配重 38 kg 為假設。',
    ],
    refs: ['maeo2023', 'hussain2020', 'lifefitness_crossover'],
    trendNote: '已有三頭長頭長度與下壓疲勞文獻參考，目前尚未列入自動化趨勢比對項目。',
  },
  curl: {
    assumptions: [
      '站姿垂手握剛體槓身，雙手可橫向互推／互拉；每幀維持系統重心在腳掌中段上方。',
      '反握二頭肌偏好設為 1.6×；示範負重 0.35× 體重為假設。',
    ],
    refs: ['oliveira2009', 'oliveira2009curl', 'kleiber2015', 'marcolin2018'],
  },
  'reverse-curl': {
    assumptions: [
      '正握（旋前）時模型調降二頭肌偏好（0.6×）由肱肌／肱橈肌分擔（註：模型 brach 為肱肌＋肱橈肌合併）。',
      '站姿平衡與示範負重（0.35× 體重）假設同槓鈴彎舉。',
    ],
    refs: ['kleiber2015', 'oliveira2009', 'marcolin2018'],
  },
  'lat-raise': {
    assumptions: [
      '站姿兩手各持獨立啞鈴（無剛體槓互推），每幀維持系統總重心在腳掌中段上方。',
      '手部路徑假設：從體側 14°（避開大腿）沿肩胛平面（前偏 30°）或冠狀面（0°）外展至上舉高度，手肘固定微彎；模型不含肱骨內外旋自由度，無法區分內旋／外旋握法差異。',
      '啞鈴尺寸與預設每顆 8 kg 為假設。',
    ],
    refs: ['coratella2020', 'campos2020', 'reinold2007', 'ackland2008'],
  },
  'db-curl': {
    assumptions: [
      '站姿兩手各持獨立啞鈴（無剛體槓互推），上臂微外開 8° 避開髖部，每幀維持系統總重心在腳掌中段上方。',
      '反握二頭肌偏好沿用現有槓鈴彎舉機制（1.6×）；啞鈴尺寸與預設每顆 12 kg（雙手 24 kg）為假設。',
    ],
    refs: ['coratella2023', 'kleiber2015', 'oliveira2009', 'oliveira2009curl', 'marcolin2018'],
  },
  'hammer-curl': {
    assumptions: [
      '站姿兩手各持獨立啞鈴採對握（掌心相對、啞鈴垂直於前臂），無剛體槓互推；每幀維持系統總重心在腳掌中段上方。',
      '錘式對握沿用現有對握二頭肌偏好係數（1.0×，同坐姿划船 V 把），不另設單獨特例；註：模型 brach 為肱肌＋肱橈肌合併，啞鈴尺寸與預設每顆 12 kg 為假設。',
    ],
    refs: ['coratella2023', 'kleiber2015', 'marcolin2018'],
  },
  shrug: {
    assumptions: [
      '站姿手臂垂直垂於大腿前，雙手透過剛體槓身可橫向互推／互拉，僅動肩胛上提／後收。',
      '示範負重 1.2× 體重為假設。',
    ],
    refs: ['andersen2008', 'pizzari2014'],
    trendNote: '已有聳肩上斜方肌高活化文獻參考，目前尚未列入自動化趨勢比對項目。',
  },
};

// 單腿條目沿用原機型資料；文獻僅支持器械或肌群趨勢，未驗證此單側擺位與負重。
for (const [id, base, note] of [
  ['single-leg-ext', 'leg-ext', '右腿為工作腿；預設配重取雙腿版總配重的一半，全部由工作腿承擔。對側腿離開滾輪。'],
  ['single-leg-curl-seated', 'leg-curl', '右腿為工作腿；預設配重取雙腿版總配重的一半，全部由工作腿承擔。對側腿離開滾輪。'],
  ['single-leg-curl-prone', 'lying-leg-curl', '右腿為工作腿；預設配重取雙腿版總配重的一半，全部由工作腿承擔。對側腿離開滾輪。'],
  ['single-leg-press', 'leg-press', '右腿為工作腿；示範總阻力取雙腿版一半，包含同款 50 kg 空滑台與較少掛片。對側腳放在座椅旁地面，不碰滑台；擺位屬教練原則／未有同機型出處。'],
]) {
  SOURCES[id] = { ...SOURCES[base], assumptions: [note,
    '器械尺寸、凸輪與力線沿用對應雙腿版；尚無單腿版的機台阻力曲線或同條件量測。',
    ...SOURCES[base].assumptions.filter((item) => !/示範配重|示範掛片/.test(item))],
    trendNote: '單腿版目前僅作與雙腿每肢的模型等價檢查，沒有同條件單側實測驗證。' };
}

// 當參數被使用者自訂、對不上清單變化式時，依 lift 對應預設來源鍵
const LIFT_FALLBACK_ID = {
  pushup: 'pushup', dips: 'dips', pullup: 'pullup', assistpullup: 'assist-pullup',
  squat: 'squat-high',
  deadlift: 'deadlift',
  rdl: 'rdl',
  row: 'row',
  ohp: 'ohp',
  bench: 'bench',
  goodmorning: 'good-morning',
  curl: 'curl',
  shrug: 'shrug',
  uprow: 'uprow',
  hipthrust: 'hip-thrust',
  hipthrustmachine: 'hip-thrust-machine', beltsquat: 'belt-squat', pendulumsquat: 'pendulum-squat',
  horizontallegpress: 'horizontal-leg-press', chestsupportedrowmachine: 'chest-supported-row-machine', tbarrow: 't-bar-row',
  smith: 'smith-squat',
  legpress: 'leg-press',
  singlelegpress: 'single-leg-press',
  pulldown: 'pulldown',
  cablerow: 'cable-row',
  pushdown: 'pushdown',
  legext: 'leg-ext',
  legcurl: 'leg-curl',
  singlelegext: 'single-leg-ext',
  singlelegcurlseated: 'single-leg-curl-seated',
  singlelegcurlprone: 'single-leg-curl-prone',
  chestpress: 'chest-press',
  pecdeck: 'pec-deck',
  reversedeck: 'reverse-deck',
  backext: 'back-extension',
  hacksquat: 'hack-squat',
  machinepress: 'machine-press',
  calfraise: 'calf-raise-standing',
  hipabd: 'hip-abduction',
  cablefly: 'cable-fly-mid',
  dbbench: 'db-bench',
  dbpress: 'db-press',
  latraise: 'lat-raise',
  dbcurl: 'db-curl',
  dbreversefly: 'db-reverse-fly',
  skullcrusher: 'skull-crusher', dboverheadext: 'db-overhead-ext', cableoverheadext: 'cable-overhead-ext',
  preachercurl: 'preacher-curl', inclinedbcurl: 'incline-db-curl', dbfrontraise: 'db-front-raise',
  dbpullover: 'db-pullover', chestsupportedrow: 'chest-supported-row', cablepullthrough: 'cable-pull-through',
  goblet: 'goblet-squat',
  splitsquat: 'split-squat',
  bulgariansplitsquat: 'db-bulgarian-split-squat',
  staticlunge: 'db-static-lunge',
};

export function getSourceInfo(lift, catalogId) {
  const key = (catalogId && SOURCES[catalogId]) ? catalogId : LIFT_FALLBACK_ID[lift];
  const entry = SOURCES[key] || { assumptions: [], refs: [] };
  const trends = trendStatus.byId[key] || [];
  const passCount = trends.filter((t) => t.pass).length;
  let badge;
  if (trends.length > 0) {
    if (passCount === trends.length) badge = { kind: 'ok', text: `文獻比對 ${passCount}/${trends.length} 一致` };
    else if (passCount === 0) badge = { kind: 'fail', text: `文獻比對 0/${trends.length} 不一致` };
    else badge = { kind: 'warn', text: `文獻比對 ${passCount}/${trends.length} 一致` };
  } else if (entry.noStudy) {
    badge = { kind: 'none', text: '尚無直接研究' };
  } else {
    badge = { kind: 'info', text: '已附參考文獻' };
  }
  return {
    key,
    assumptions: [...entry.assumptions, ...COMMON_ASSUMPTIONS],
    refs: entry.refs.map((id) => REFS[id]).filter(Boolean),
    trends,
    trendNote: entry.trendNote || null,
    noStudy: !!entry.noStudy,
    badge,
  };
}
