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
  { name: 'Virat Kohli', role: 'BAT', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 96 },
  { name: 'Jasprit Bumrah', role: 'BOWL', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 97 },
  { name: 'Rohit Sharma', role: 'BAT', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 93 },
  { name: 'MS Dhoni', role: 'WK', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 91 },
  { name: 'Hardik Pandya', role: 'AR', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 92 },
  { name: 'Rashid Khan', role: 'BOWL', country: 'Afghanistan', overseas: true, basePrice: 200, set: 'Marquee', rating: 95 },
  { name: 'Pat Cummins', role: 'BOWL', country: 'Australia', overseas: true, basePrice: 200, set: 'Marquee', rating: 92 },
  { name: 'Jos Buttler', role: 'WK', country: 'England', overseas: true, basePrice: 200, set: 'Marquee', rating: 93 },
  { name: 'Rishabh Pant', role: 'WK', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 92 },
  { name: 'Suryakumar Yadav', role: 'BAT', country: 'India', overseas: false, basePrice: 200, set: 'Marquee', rating: 95 },

  // Batsmen Set
  { name: 'Shubman Gill', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 90 },
  { name: 'Yashasvi Jaiswal', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 89 },
  { name: 'Travis Head', role: 'BAT', country: 'Australia', overseas: true, basePrice: 200, set: 'Batters', rating: 92 },
  { name: 'Shreyas Iyer', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 88 },
  { name: 'Ruturaj Gaikwad', role: 'BAT', country: 'India', overseas: false, basePrice: 150, set: 'Batters', rating: 88 },
  { name: 'David Miller', role: 'BAT', country: 'South Africa', overseas: true, basePrice: 150, set: 'Batters', rating: 86 },
  { name: 'Rinku Singh', role: 'BAT', country: 'India', overseas: false, basePrice: 100, set: 'Batters', rating: 87 },
  { name: 'Tilak Varma', role: 'BAT', country: 'India', overseas: false, basePrice: 100, set: 'Batters', rating: 86 },
  { name: 'Devon Conway', role: 'BAT', country: 'New Zealand', overseas: true, basePrice: 150, set: 'Batters', rating: 85 },
  { name: 'Faf du Plessis', role: 'BAT', country: 'South Africa', overseas: true, basePrice: 150, set: 'Batters', rating: 84 },
  { name: 'Sai Sudharsan', role: 'BAT', country: 'India', overseas: false, basePrice: 75, set: 'Batters', rating: 84 },
  { name: 'Abhishek Sharma', role: 'BAT', country: 'India', overseas: false, basePrice: 100, set: 'Batters', rating: 87 },

  // All-Rounders Set
  { name: 'Ravindra Jadeja', role: 'AR', country: 'India', overseas: false, basePrice: 200, set: 'All-Rounders', rating: 91 },
  { name: 'Andre Russell', role: 'AR', country: 'West Indies', overseas: true, basePrice: 200, set: 'All-Rounders', rating: 90 },
  { name: 'Sunil Narine', role: 'AR', country: 'West Indies', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 91 },
  { name: 'Glenn Maxwell', role: 'AR', country: 'Australia', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 86 },
  { name: 'Axar Patel', role: 'AR', country: 'India', overseas: false, basePrice: 150, set: 'All-Rounders', rating: 88 },
  { name: 'Cameron Green', role: 'AR', country: 'Australia', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 85 },
  { name: 'Marcus Stoinis', role: 'AR', country: 'Australia', overseas: true, basePrice: 100, set: 'All-Rounders', rating: 84 },
  { name: 'Shivam Dube', role: 'AR', country: 'India', overseas: false, basePrice: 100, set: 'All-Rounders', rating: 86 },
  { name: 'Nitish Kumar Reddy', role: 'AR', country: 'India', overseas: false, basePrice: 75, set: 'All-Rounders', rating: 83 },
  { name: 'Sam Curran', role: 'AR', country: 'England', overseas: true, basePrice: 150, set: 'All-Rounders', rating: 83 },
  { name: 'Washington Sundar', role: 'AR', country: 'India', overseas: false, basePrice: 75, set: 'All-Rounders', rating: 82 },
  { name: 'Venkatesh Iyer', role: 'AR', country: 'India', overseas: false, basePrice: 100, set: 'All-Rounders', rating: 84 },

  // Wicketkeepers Set
  { name: 'KL Rahul', role: 'WK', country: 'India', overseas: false, basePrice: 200, set: 'Wicketkeepers', rating: 89 },
  { name: 'Sanju Samson', role: 'WK', country: 'India', overseas: false, basePrice: 150, set: 'Wicketkeepers', rating: 89 },
  { name: 'Heinrich Klaasen', role: 'WK', country: 'South Africa', overseas: true, basePrice: 200, set: 'Wicketkeepers', rating: 92 },
  { name: 'Nicholas Pooran', role: 'WK', country: 'West Indies', overseas: true, basePrice: 150, set: 'Wicketkeepers', rating: 90 },
  { name: 'Ishan Kishan', role: 'WK', country: 'India', overseas: false, basePrice: 150, set: 'Wicketkeepers', rating: 85 },
  { name: 'Quinton de Kock', role: 'WK', country: 'South Africa', overseas: true, basePrice: 150, set: 'Wicketkeepers', rating: 86 },
  { name: 'Phil Salt', role: 'WK', country: 'England', overseas: true, basePrice: 100, set: 'Wicketkeepers', rating: 85 },
  { name: 'Jitesh Sharma', role: 'WK', country: 'India', overseas: false, basePrice: 75, set: 'Wicketkeepers', rating: 80 },

  // Bowlers Set
  { name: 'Mitchell Starc', role: 'BOWL', country: 'Australia', overseas: true, basePrice: 200, set: 'Bowlers', rating: 89 },
  { name: 'Trent Boult', role: 'BOWL', country: 'New Zealand', overseas: true, basePrice: 150, set: 'Bowlers', rating: 89 },
  { name: 'Mohammed Shami', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 89 },
  { name: 'Arshdeep Singh', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 88 },
  { name: 'Kuldeep Yadav', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 89 },
  { name: 'Yuzvendra Chahal', role: 'BOWL', country: 'India', overseas: false, basePrice: 150, set: 'Bowlers', rating: 87 },
  { name: 'Matheesha Pathirana', role: 'BOWL', country: 'Sri Lanka', overseas: true, basePrice: 100, set: 'Bowlers', rating: 87 },
  { name: 'Mohammed Siraj', role: 'BOWL', country: 'India', overseas: false, basePrice: 100, set: 'Bowlers', rating: 85 },
  { name: 'Kagiso Rabada', role: 'BOWL', country: 'South Africa', overseas: true, basePrice: 150, set: 'Bowlers', rating: 87 },
  { name: 'Varun Chakravarthy', role: 'BOWL', country: 'India', overseas: false, basePrice: 100, set: 'Bowlers', rating: 86 },
  { name: 'Bhuvneshwar Kumar', role: 'BOWL', country: 'India', overseas: false, basePrice: 100, set: 'Bowlers', rating: 83 },
  { name: 'T Natarajan', role: 'BOWL', country: 'India', overseas: false, basePrice: 75, set: 'Bowlers', rating: 82 },
  { name: 'Ravi Bishnoi', role: 'BOWL', country: 'India', overseas: false, basePrice: 75, set: 'Bowlers', rating: 83 },
  { name: 'Harshit Rana', role: 'BOWL', country: 'India', overseas: false, basePrice: 50, set: 'Bowlers', rating: 81 },
  { name: 'Mayank Yadav', role: 'BOWL', country: 'India', overseas: false, basePrice: 50, set: 'Bowlers', rating: 82 },
  { name: 'Josh Hazlewood', role: 'BOWL', country: 'Australia', overseas: true, basePrice: 150, set: 'Bowlers', rating: 88 },
  { name: 'Noor Ahmad', role: 'BOWL', country: 'Afghanistan', overseas: true, basePrice: 75, set: 'Bowlers', rating: 84 },
  { name: 'Avesh Khan', role: 'BOWL', country: 'India', overseas: false, basePrice: 75, set: 'Bowlers', rating: 80 },
];

const CUSTOM_TOURNAMENT_TEAMS = [
  { id: 'team-1', code: 'ROY', name: 'Royal Strikers', color: '#0E2666', textColor: '#F5B700', botStyle: 'BALANCED' },
  { id: 'team-2', code: 'TIT', name: 'Thunder Titans', color: '#DC2626', textColor: '#FFFFFF', botStyle: 'AGGRESSIVE' },
  { id: 'team-3', code: 'KNG', name: 'Rising Kings', color: '#059669', textColor: '#FFFFFF', botStyle: 'VALUE_HUNTER' },
  { id: 'team-4', code: 'EAG', name: 'Golden Eagles', color: '#D97706', textColor: '#111827', botStyle: 'SNIPER' },
];

module.exports = {
  IPL_TEAMS,
  IPL_PLAYERS,
  CUSTOM_TOURNAMENT_TEAMS,
};
