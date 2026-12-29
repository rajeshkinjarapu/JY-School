const TEAM_SLOGANS = {
  MI: { slogan: 'One Family!', hashtag: '#OneFamily' },
  CSK: { slogan: 'Whistle Podu!', hashtag: '#WhistlePodu' },
  RCB: { slogan: 'Play Bold!', hashtag: '#PlayBold' },
  KKR: { slogan: 'Korbo Lorbo Jeetbo Re!', hashtag: '#AmiKKR' },
  DC: { slogan: 'Roar Machaa!', hashtag: '#RoarMachaa' },
  PBKS: { slogan: 'Sadda Punjab!', hashtag: '#SaddaPunjab' },
  RR: { slogan: 'Halla Bol!', hashtag: '#HallaBol' },
  SRH: { slogan: 'Orange Army!', hashtag: '#OrangeArmy' },
  GT: { slogan: 'Aava De!', hashtag: '#AavaDe' },
  LSG: { slogan: 'Gazab Andaz!', hashtag: '#GazabAndaz' },
};

const MODE_CONFIGS = {
  MEGA: { label: 'IPL Mega Auction', purse: 12000, minSquad: 15, maxSquad: 18, maxOverseas: 8, currencyMode: 'LAKHS' },
  MINI: { label: 'IPL Mini 2027', purse: 13000, minSquad: 15, maxSquad: 18, maxOverseas: 8, currencyMode: 'LAKHS' },
  CLASSIC_11: { label: '11-Player Classic', purse: 9000, minSquad: 11, maxSquad: 11, maxOverseas: 4, currencyMode: 'LAKHS' },
  SPRINT_5: { label: '5-Player Sprint', purse: 6000, minSquad: 5, maxSquad: 5, maxOverseas: 2, currencyMode: 'LAKHS' },
  CUSTOM: { label: 'Local Tournament', purse: 5000, minSquad: 6, maxSquad: 15, maxOverseas: 15, currencyMode: 'POINTS' },
};

const IPL_TEAMS = [
  { id: 'csk', code: 'CSK', name: 'Chennai Super Kings', color: '#F9CD05', textColor: '#111827', botStyle: 'BALANCED' },
  { id: 'mi', code: 'MI', name: 'Mumbai Indians', color: '#004BA0', textColor: '#FFFFFF', botStyle: 'AGGRESSIVE' },
  { id: 'rcb', code: 'RCB', name: 'Royal Challengers Bengaluru', color: '#EC1C24', textColor: '#FFFFFF', botStyle: 'AGGRESSIVE' },
  { id: 'kkr', code: 'KKR', name: 'Kolkata Knight Riders', color: '#3A225D', textColor: '#F5B700', botStyle: 'SNIPER' },
  { id: 'srh', code: 'SRH', name: 'Sunrisers Hyderabad', color: '#F26522', textColor: '#FFFFFF', botStyle: 'AGGRESSIVE' },
  { id: 'rr', code: 'RR', name: 'Rajasthan Royals', color: '#EA1A85', textColor: '#FFFFFF', botStyle: 'VALUE_HUNTER' },
  { id: 'dc', code: 'DC', name: 'Delhi Capitals', color: '#17479E', textColor: '#FFFFFF', botStyle: 'BALANCED' },
  { id: 'pbks', code: 'PBKS', name: 'Punjab Kings', color: '#ED1B24', textColor: '#FDE68A', botStyle: 'SNIPER' },
  { id: 'lsg', code: 'LSG', name: 'Lucknow Super Giants', color: '#00A8E8', textColor: '#FFFFFF', botStyle: 'VALUE_HUNTER' },
  { id: 'gt', code: 'GT', name: 'Gujarat Titans', color: '#1B2133', textColor: '#F5B700', botStyle: 'BALANCED' },
];

// Prices stored in Lakhs (100 = 1 Cr, 200 = 2 Cr, 50 = 50 L)
const IPL_PLAYERS = [
  // Marquee Set
  { name: 'Virat Kohli', role: 'BAT', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 96, stats: { m: 252, r: 8004, sr: 131.9 }, traits: ['Anchor', 'Chase Master'] },
  { name: 'Jasprit Bumrah', role: 'BOWL', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 97, stats: { m: 158, w: 187, econ: 7.34 }, traits: ['Death Specialist', 'Powerplay Bowler'] },
  { name: 'Rohit Sharma', role: 'BAT', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 93, stats: { m: 257, r: 6628, sr: 131.1 }, traits: ['Powerplay Opener', 'Captain'] },
  { name: 'MS Dhoni', role: 'WK', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 91, stats: { m: 264, r: 5243, sr: 137.5 }, traits: ['Finisher', 'Captain'] },
  { name: 'Hardik Pandya', role: 'AR', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 92, stats: { m: 137, r: 2525, w: 64 }, traits: ['Finisher', 'Power Hitter'] },
  { name: 'Rashid Khan', role: 'BOWL', country: 'Afghanistan', overseas: true, basePrice: 200, set: 'Marquee', rating: 95, stats: { m: 121, w: 149, econ: 6.82 }, traits: ['Spinner', 'Death Specialist'] },
  { name: 'Pat Cummins', role: 'BOWL', country: 'Australia', overseas: true, basePrice: 200, set: 'Marquee', rating: 92, stats: { m: 58, w: 63, econ: 8.75 }, traits: ['Captain', 'Powerplay Bowler'] },
  { name: 'Jos Buttler', role: 'WK', country: 'England', overseas: true, basePrice: 200, set: 'Marquee', rating: 93, stats: { m: 107, r: 3582, sr: 147.5 }, traits: ['Powerplay Opener', 'Power Hitter'] },
  { name: 'Rishabh Pant', role: 'WK', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 92, stats: { m: 111, r: 3284, sr: 148.9 }, traits: ['Power Hitter', 'Finisher'] },
  { name: 'Suryakumar Yadav', role: 'BAT', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 95, stats: { m: 179, r: 4581, sr: 148.6 }, traits: ['360° Striker', 'Middle-Overs Accelerator'] },

  // Batters Set
  { name: 'Shubman Gill', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 90, stats: { m: 103, r: 3216, sr: 135.7 }, traits: ['Powerplay Opener', 'Anchor'] },
  { name: 'Yashasvi Jaiswal', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 89, stats: { m: 52, r: 1607, sr: 150.6 }, traits: ['Powerplay Opener', 'Aggressive'] },
  { name: 'Travis Head', role: 'BAT', country: 'Australia', overseas: true, basePrice: 200, set: 'Batters', rating: 92, stats: { m: 25, r: 772, sr: 173.1 }, traits: ['Powerplay Opener', 'Power Hitter'] },
  { name: 'Shreyas Iyer', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 88, stats: { m: 115, r: 3127, sr: 127.5 }, traits: ['Captain', 'Anchor'] },
  { name: 'Ruturaj Gaikwad', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 88, stats: { m: 66, r: 2380, sr: 136.9 }, traits: ['Powerplay Opener', 'Captain'] },
  { name: 'David Miller', role: 'BAT', country: 'South Africa', overseas: true, basePrice: 150, set: 'Batters', rating: 86, stats: { m: 130, r: 2924, sr: 139.2 }, traits: ['Finisher', 'Power Hitter'] },
  { name: 'Rinku Singh', role: 'BAT', country: 'India', overseas: false, basePrice: 100, set: 'Batters', rating: 87, stats: { m: 46, r: 893, sr: 143.3 }, traits: ['Finisher', 'Clutch'] },
  { name: 'Tilak Varma', role: 'BAT', country: 'India', overseas: false, basePrice: 100, set: 'Batters', rating: 86, stats: { m: 38, r: 1156, sr: 146.3 }, traits: ['Middle-Overs Accelerator'] },
  { name: 'Devon Conway', role: 'BAT', country: 'New Zealand', overseas: true, basePrice: 150, set: 'Batters', rating: 85, stats: { m: 23, r: 924, sr: 141.3 }, traits: ['Powerplay Opener', 'Consistent'] },
  { name: 'Faf du Plessis', role: 'BAT', country: 'South Africa', overseas: true, basePrice: 150, set: 'Batters', rating: 84, stats: { m: 145, r: 4571, sr: 136.4 }, traits: ['Powerplay Opener', 'Leader'] },
  { name: 'Sai Sudharsan', role: 'BAT', country: 'India', overseas: false, basePrice: 75, set: 'Batters', rating: 84, stats: { m: 25, r: 1034, sr: 139.2 }, traits: ['Anchor', 'Consistent'] },
  { name: 'Abhishek Sharma', role: 'BAT', country: 'India', overseas: false, basePrice: 100, set: 'Batters', rating: 87, stats: { m: 63, r: 1377, sr: 155.2 }, traits: ['Powerplay Opener', 'Power Hitter'] },

  // All-Rounders Set
  { name: 'Ravindra Jadeja', role: 'AR', country: 'India', overseas: false, basePrice: 200, set: 'All-Rounders', rating: 91, stats: { m: 240, r: 2959, w: 160 }, traits: ['Spinner', 'Finisher'] },
  { name: 'Andre Russell', role: 'AR', country: 'West Indies', overseas: true, basePrice: 200, set: 'All-Rounders', rating: 90, stats: { m: 127, r: 2484, w: 115 }, traits: ['Finisher', 'Power Hitter'] },
  { name: 'Sunil Narine', role: 'AR', country: 'West Indies', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 91, stats: { m: 177, r: 1534, w: 180 }, traits: ['Spinner', 'Powerplay Opener'] },
  { name: 'Glenn Maxwell', role: 'AR', country: 'Australia', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 86, stats: { m: 134, r: 2771, w: 37 }, traits: ['Power Hitter', 'Off-Spinner'] },
  { name: 'Axar Patel', role: 'AR', country: 'India', overseas: false, basePrice: 150, set: 'All-Rounders', rating: 88, stats: { m: 150, r: 1653, w: 123 }, traits: ['Spinner', 'Economy'] },
  { name: 'Cameron Green', role: 'AR', country: 'Australia', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 85, stats: { m: 29, r: 707, w: 16 }, traits: ['Power Hitter', 'Pace AR'] },
  { name: 'Marcus Stoinis', role: 'AR', country: 'Australia', overseas: true, basePrice: 100, set: 'All-Rounders', rating: 84, stats: { m: 96, r: 1866, w: 43 }, traits: ['Finisher', 'Power Hitter'] },
  { name: 'Shivam Dube', role: 'AR', country: 'India', overseas: false, basePrice: 100, set: 'All-Rounders', rating: 86, stats: { m: 65, r: 1502, sr: 146.7 }, traits: ['Spin Basher', 'Finisher'] },
  { name: 'Nitish Kumar Reddy', role: 'AR', country: 'India', overseas: false, basePrice: 75, set: 'All-Rounders', rating: 83, stats: { m: 15, r: 303, sr: 142.9 }, traits: ['Emerging Star', 'Pace AR'] },
  { name: 'Sam Curran', role: 'AR', country: 'England', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 83, stats: { m: 59, r: 883, w: 58 }, traits: ['Death Specialist', 'Swing'] },
  { name: 'Washington Sundar', role: 'AR', country: 'India', overseas: false, basePrice: 75, set: 'All-Rounders', rating: 82, stats: { m: 60, w: 37, econ: 7.54 }, traits: ['Spinner', 'Powerplay Bowler'] },
  { name: 'Venkatesh Iyer', role: 'AR', country: 'India', overseas: false, basePrice: 100, set: 'All-Rounders', rating: 84, stats: { m: 51, r: 1326, sr: 137.1 }, traits: ['Power Hitter', 'Big-Match'] },

  // Wicketkeepers Set
  { name: 'KL Rahul', role: 'WK', country: 'India', overseas: false, basePrice: 200, set: 'Wicketkeepers', rating: 89, stats: { m: 132, r: 4683, sr: 134.6 }, traits: ['Anchor', 'Powerplay Opener'] },
  { name: 'Sanju Samson', role: 'WK', country: 'India', overseas: false, basePrice: 150, set: 'Wicketkeepers', rating: 89, stats: { m: 168, r: 4419, sr: 138.9 }, traits: ['Power Hitter', 'Captain'] },
  { name: 'Heinrich Klaasen', role: 'WK', country: 'South Africa', overseas: true, basePrice: 200, set: 'Wicketkeepers', rating: 92, stats: { m: 35, r: 993, sr: 168.3 }, traits: ['Finisher', 'Spin Basher'] },
  { name: 'Nicholas Pooran', role: 'WK', country: 'West Indies', overseas: true, basePrice: 150, set: 'Wicketkeepers', rating: 90, stats: { m: 76, r: 1769, sr: 162.3 }, traits: ['Finisher', 'Power Hitter'] },
  { name: 'Ishan Kishan', role: 'WK', country: 'India', overseas: false, basePrice: 150, set: 'Wicketkeepers', rating: 85, stats: { m: 105, r: 2644, sr: 135.9 }, traits: ['Powerplay Opener', 'Left-Hander'] },
  { name: 'Quinton de Kock', role: 'WK', country: 'South Africa', overseas: true, basePrice: 150, set: 'Wicketkeepers', rating: 86, stats: { m: 107, r: 3157, sr: 134.2 }, traits: ['Powerplay Opener', 'Keeper'] },
  { name: 'Phil Salt', role: 'WK', country: 'England', overseas: true, basePrice: 100, set: 'Wicketkeepers', rating: 85, stats: { m: 21, r: 653, sr: 175.5 }, traits: ['Powerplay Opener', 'Aggressive'] },
  { name: 'Jitesh Sharma', role: 'WK', country: 'India', overseas: false, basePrice: 75, set: 'Wicketkeepers', rating: 80, stats: { m: 40, r: 730, sr: 151.1 }, traits: ['Finisher', 'Fearless'] },

  // Bowlers Set
  { name: 'Mitchell Starc', role: 'BOWL', country: 'Australia', overseas: true, basePrice: 200, set: 'Bowlers', rating: 89, stats: { m: 41, w: 51, econ: 8.21 }, traits: ['Powerplay Bowler', 'Express Pace'] },
  { name: 'Trent Boult', role: 'BOWL', country: 'New Zealand', overseas: true, basePrice: 150, set: 'Bowlers', rating: 89, stats: { m: 104, w: 121, econ: 8.29 }, traits: ['Powerplay Bowler', 'Swing'] },
  { name: 'Mohammed Shami', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 89, stats: { m: 110, w: 127, econ: 8.44 }, traits: ['Powerplay Bowler', 'Seam'] },
  { name: 'Arshdeep Singh', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 88, stats: { m: 65, w: 76, econ: 9.03 }, traits: ['Death Specialist', 'Swing'] },
  { name: 'Kuldeep Yadav', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 89, stats: { m: 84, w: 87, econ: 8.15 }, traits: ['Spinner', 'Wicket-Taker'] },
  { name: 'Yuzvendra Chahal', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 87, stats: { m: 160, w: 205, econ: 7.84 }, traits: ['Spinner', 'Leg-Break'] },
  { name: 'Matheesha Pathirana', role: 'BOWL', country: 'Sri Lanka', overseas: true, basePrice: 100, set: 'Bowlers', rating: 87, stats: { m: 20, w: 34, econ: 7.88 }, traits: ['Death Specialist', 'Slinger'] },
  { name: 'Mohammed Siraj', role: 'BOWL', country: 'India', overseas: false, basePrice: 100, set: 'Bowlers', rating: 85, stats: { m: 93, w: 93, econ: 8.65 }, traits: ['Powerplay Bowler', 'Express Pace'] },
  { name: 'Kagiso Rabada', role: 'BOWL', country: 'South Africa', overseas: true, basePrice: 150, set: 'Bowlers', rating: 87, stats: { m: 80, w: 117, econ: 8.48 }, traits: ['Death Specialist', 'Express Pace'] },
  { name: 'Varun Chakravarthy', role: 'BOWL', country: 'India', overseas: false, basePrice: 100, set: 'Bowlers', rating: 86, stats: { m: 71, w: 83, econ: 7.56 }, traits: ['Spinner', 'Mystery'] },
  { name: 'Bhuvneshwar Kumar', role: 'BOWL', country: 'India', overseas: false, basePrice: 100, set: 'Bowlers', rating: 83, stats: { m: 176, w: 181, econ: 7.56 }, traits: ['Powerplay Bowler', 'Swing'] },
  { name: 'T Natarajan', role: 'BOWL', country: 'India', overseas: false, basePrice: 75, set: 'Bowlers', rating: 82, stats: { m: 61, w: 67, econ: 8.84 }, traits: ['Death Specialist', 'Yorkers'] },
  { name: 'Ravi Bishnoi', role: 'BOWL', country: 'India', overseas: false, basePrice: 75, set: 'Bowlers', rating: 83, stats: { m: 66, w: 63, econ: 7.81 }, traits: ['Spinner', 'Googly'] },
  { name: 'Harshit Rana', role: 'BOWL', country: 'India', overseas: false, basePrice: 50, set: 'Bowlers', rating: 81, stats: { m: 21, w: 25, econ: 9.08 }, traits: ['Death Specialist', 'Hit-The-Deck'] },
  { name: 'Mayank Yadav', role: 'BOWL', country: 'India', overseas: false, basePrice: 50, set: 'Bowlers', rating: 82, stats: { m: 4, w: 7, econ: 6.98 }, traits: ['Express Pace', 'Emerging Star'] },
  { name: 'Josh Hazlewood', role: 'BOWL', country: 'Australia', overseas: true, basePrice: 150, set: 'Bowlers', rating: 88, stats: { m: 27, w: 35, econ: 8.06 }, traits: ['Powerplay Bowler', 'Line & Length'] },
  { name: 'Noor Ahmad', role: 'BOWL', country: 'Afghanistan', overseas: true, basePrice: 75, set: 'Bowlers', rating: 84, stats: { m: 23, w: 24, econ: 8.04 }, traits: ['Spinner', 'Wrist-Spin'] },
  { name: 'Avesh Khan', role: 'BOWL', country: 'India', overseas: false, basePrice: 75, set: 'Bowlers', rating: 80, stats: { m: 63, w: 74, econ: 9.04 }, traits: ['Death Specialist', 'Hard Length'] },
];

// Core retained players for MINI 2027 mode (deducted from ₹130 Cr cap = 13000 Lakhs)
const MINI_RETENTIONS = {
  CSK: [
    { name: 'Ruturaj Gaikwad', price: 1800 },
    { name: 'Sanju Samson', price: 1800 },
    { name: 'Shivam Dube', price: 1200 },
    { name: 'Noor Ahmad', price: 1000 },
  ],
  MI: [
    { name: 'Jasprit Bumrah', price: 1800 },
    { name: 'Suryakumar Yadav', price: 1635 },
    { name: 'Hardik Pandya', price: 1635 },
    { name: 'Tilak Varma', price: 800 },
  ],
  RCB: [
    { name: 'Virat Kohli', price: 2100 },
    { name: 'Josh Hazlewood', price: 1250 },
    { name: 'Phil Salt', price: 1150 },
  ],
  KKR: [
    { name: 'Sunil Narine', price: 1200 },
    { name: 'Rinku Singh', price: 1300 },
    { name: 'Varun Chakravarthy', price: 1200 },
    { name: 'Harshit Rana', price: 400 },
  ],
  SRH: [
    { name: 'Heinrich Klaasen', price: 2300 },
    { name: 'Pat Cummins', price: 1800 },
    { name: 'Travis Head', price: 1400 },
    { name: 'Abhishek Sharma', price: 1400 },
  ],
  RR: [
    { name: 'Yashasvi Jaiswal', price: 1800 },
    { name: 'Ravindra Jadeja', price: 1400 },
    { name: 'Sam Curran', price: 900 },
  ],
  DC: [
    { name: 'Axar Patel', price: 1650 },
    { name: 'Kuldeep Yadav', price: 1325 },
    { name: 'KL Rahul', price: 1400 },
  ],
  PBKS: [
    { name: 'Shreyas Iyer', price: 2675 },
    { name: 'Arshdeep Singh', price: 1800 },
    { name: 'Yuzvendra Chahal', price: 1800 },
  ],
  LSG: [
    { name: 'Rishabh Pant', price: 2700 },
    { name: 'Nicholas Pooran', price: 2100 },
    { name: 'Ravi Bishnoi', price: 1100 },
    { name: 'Mayank Yadav', price: 1100 },
  ],
  GT: [
    { name: 'Rashid Khan', price: 1800 },
    { name: 'Shubman Gill', price: 1650 },
    { name: 'Sai Sudharsan', price: 850 },
    { name: 'Mohammed Siraj', price: 1225 },
  ],
};

const CUSTOM_TOURNAMENT_TEAMS = [
  { id: 'team-1', code: 'ROY', name: 'Royal Strikers', color: '#0E2666', textColor: '#F5B700', botStyle: 'BALANCED' },
  { id: 'team-2', code: 'TIT', name: 'Thunder Titans', color: '#DC2626', textColor: '#FFFFFF', botStyle: 'AGGRESSIVE' },
  { id: 'team-3', code: 'KNG', name: 'Rising Kings', color: '#059669', textColor: '#FFFFFF', botStyle: 'VALUE_HUNTER' },
  { id: 'team-4', code: 'EAG', name: 'Golden Eagles', color: '#D97706', textColor: '#111827', botStyle: 'SNIPER' },
];

module.exports = {
  TEAM_SLOGANS,
  MODE_CONFIGS,
  MINI_RETENTIONS,
  IPL_TEAMS,
  IPL_PLAYERS,
  CUSTOM_TOURNAMENT_TEAMS,
};
