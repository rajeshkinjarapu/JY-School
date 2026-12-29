import '../models/auction_models.dart';

class AuctionModePreset {
  final String id;
  final String label;
  final String shortDesc;
  final int purse;
  final int minSquad;
  final int maxSquad;
  final int maxOverseas;
  final String currencyMode;

  const AuctionModePreset({
    required this.id,
    required this.label,
    required this.shortDesc,
    required this.purse,
    required this.minSquad,
    required this.maxSquad,
    required this.maxOverseas,
    required this.currencyMode,
  });
}

class IplPreset {
  static const Map<String, String> teamSlogans = {
    'MI': 'One Family!',
    'CSK': 'Whistle Podu!',
    'RCB': 'Play Bold!',
    'KKR': 'Korbo Lorbo Jeetbo Re!',
    'DC': 'Roar Machaa!',
    'PBKS': 'Sadda Punjab!',
    'RR': 'Halla Bol!',
    'SRH': 'Orange Army!',
    'GT': 'Aava De!',
    'LSG': 'Gazab Andaz!',
  };

  static const List<AuctionModePreset> modes = [
    AuctionModePreset(
      id: 'MEGA',
      label: 'IPL Mega',
      shortDesc: '₹120 Cr • 15–18 • 8 OS',
      purse: 12000,
      minSquad: 15,
      maxSquad: 18,
      maxOverseas: 8,
      currencyMode: 'LAKHS',
    ),
    AuctionModePreset(
      id: 'MINI',
      label: 'Mini 2027',
      shortDesc: '₹130 Cr • 15–18 • Retentions',
      purse: 13000,
      minSquad: 15,
      maxSquad: 18,
      maxOverseas: 8,
      currencyMode: 'LAKHS',
    ),
    AuctionModePreset(
      id: 'CLASSIC_11',
      label: '11-Classic',
      shortDesc: '₹90 Cr • Playing XI',
      purse: 9000,
      minSquad: 11,
      maxSquad: 11,
      maxOverseas: 4,
      currencyMode: 'LAKHS',
    ),
    AuctionModePreset(
      id: 'SPRINT_5',
      label: '5-Sprint',
      shortDesc: '₹60 Cr • Blitz Mode',
      purse: 6000,
      minSquad: 5,
      maxSquad: 5,
      maxOverseas: 2,
      currencyMode: 'LAKHS',
    ),
    AuctionModePreset(
      id: 'CUSTOM',
      label: 'Local Cup',
      shortDesc: 'Custom Teams & Pool',
      purse: 5000,
      minSquad: 6,
      maxSquad: 15,
      maxOverseas: 15,
      currencyMode: 'POINTS',
    ),
  ];

  static const Map<String, List<(String, int)>> miniRetentions = {
    'CSK': [('Ruturaj Gaikwad', 1800), ('Sanju Samson', 1800), ('Shivam Dube', 1200), ('Noor Ahmad', 1000)],
    'MI': [('Jasprit Bumrah', 1800), ('Suryakumar Yadav', 1635), ('Hardik Pandya', 1635), ('Tilak Varma', 800)],
    'RCB': [('Virat Kohli', 2100), ('Josh Hazlewood', 1250), ('Phil Salt', 1150)],
    'KKR': [('Sunil Narine', 1200), ('Rinku Singh', 1300), ('Varun Chakravarthy', 1200), ('Harshit Rana', 400)],
    'SRH': [('Heinrich Klaasen', 2300), ('Pat Cummins', 1800), ('Travis Head', 1400), ('Abhishek Sharma', 1400)],
    'RR': [('Yashasvi Jaiswal', 1800), ('Ravindra Jadeja', 1400), ('Sam Curran', 900)],
    'DC': [('Axar Patel', 1650), ('Kuldeep Yadav', 1325), ('KL Rahul', 1400)],
    'PBKS': [('Shreyas Iyer', 2675), ('Arshdeep Singh', 1800), ('Yuzvendra Chahal', 1800)],
    'LSG': [('Rishabh Pant', 2700), ('Nicholas Pooran', 2100), ('Ravi Bishnoi', 1100)],
    'GT': [('Rashid Khan', 1800), ('Shubman Gill', 1650), ('Sai Sudharsan', 850), ('Mohammed Siraj', 1225)],
  };

  static AuctionModePreset modeById(String id) {
    return modes.firstWhere((m) => m.id == id, orElse: () => modes.first);
  }

  static List<AuctionTeam> buildTeams({int purse = 12000}) {
    final specs = [
      ('csk', 'CSK', 'Chennai Super Kings', '#F9CD05', '#111827', 'BALANCED'),
      ('mi', 'MI', 'Mumbai Indians', '#004BA0', '#FFFFFF', 'AGGRESSIVE'),
      ('rcb', 'RCB', 'Royal Challengers Bengaluru', '#EC1C24', '#FFFFFF', 'AGGRESSIVE'),
      ('kkr', 'KKR', 'Kolkata Knight Riders', '#3A225D', '#F5B700', 'SNIPER'),
      ('srh', 'SRH', 'Sunrisers Hyderabad', '#F26522', '#FFFFFF', 'AGGRESSIVE'),
      ('rr', 'RR', 'Rajasthan Royals', '#EA1A85', '#FFFFFF', 'VALUE_HUNTER'),
      ('dc', 'DC', 'Delhi Capitals', '#17479E', '#FFFFFF', 'BALANCED'),
      ('pbks', 'PBKS', 'Punjab Kings', '#ED1B24', '#FDE68A', 'SNIPER'),
      ('lsg', 'LSG', 'Lucknow Super Giants', '#00A8E8', '#FFFFFF', 'VALUE_HUNTER'),
      ('gt', 'GT', 'Gujarat Titans', '#1B2133', '#F5B700', 'BALANCED'),
    ];
    return specs
        .map(
          (s) => AuctionTeam(
            id: s.$1,
            code: s.$2,
            name: s.$3,
            color: s.$4,
            textColor: s.$5,
            botStyle: s.$6,
            isBot: true,
            purse: purse,
            players: [],
          ),
        )
        .toList();
  }

  static List<AuctionPlayer> buildPlayers() {
    final specs = [
      ('Virat Kohli', 'BAT', 'India', false, 200, 'Marquee', 96, {'m': 252, 'r': 8004, 'sr': 131.9}, ['Anchor', 'Chase Master']),
      ('Jasprit Bumrah', 'BOWL', 'India', false, 200, 'Marquee', 97, {'m': 158, 'w': 187, 'econ': 7.34}, ['Death Specialist', 'Powerplay Bowler']),
      ('Rohit Sharma', 'BAT', 'India', false, 200, 'Marquee', 93, {'m': 257, 'r': 6628, 'sr': 131.1}, ['Powerplay Opener', 'Captain']),
      ('MS Dhoni', 'WK', 'India', false, 200, 'Marquee', 91, {'m': 264, 'r': 5243, 'sr': 137.5}, ['Finisher', 'Captain']),
      ('Hardik Pandya', 'AR', 'India', false, 200, 'Marquee', 92, {'m': 137, 'r': 2525, 'w': 64}, ['Finisher', 'Power Hitter']),
      ('Rashid Khan', 'BOWL', 'Afghanistan', true, 200, 'Marquee', 95, {'m': 121, 'w': 149, 'econ': 6.82}, ['Spinner', 'Death Specialist']),
      ('Pat Cummins', 'BOWL', 'Australia', true, 200, 'Marquee', 92, {'m': 58, 'w': 63, 'econ': 8.75}, ['Captain', 'Powerplay Bowler']),
      ('Jos Buttler', 'WK', 'England', true, 200, 'Marquee', 93, {'m': 107, 'r': 3582, 'sr': 147.5}, ['Powerplay Opener', 'Power Hitter']),
      ('Rishabh Pant', 'WK', 'India', false, 200, 'Marquee', 92, {'m': 111, 'r': 3284, 'sr': 148.9}, ['Power Hitter', 'Finisher']),
      ('Suryakumar Yadav', 'BAT', 'India', false, 200, 'Marquee', 95, {'m': 179, 'r': 4581, 'sr': 148.6}, ['360° Striker', 'Accelerator']),
      ('Shubman Gill', 'BAT', 'India', false, 150, 'Batters', 90, {'m': 103, 'r': 3216, 'sr': 135.7}, ['Powerplay Opener', 'Anchor']),
      ('Yashasvi Jaiswal', 'BAT', 'India', false, 150, 'Batters', 89, {'m': 52, 'r': 1607, 'sr': 150.6}, ['Powerplay Opener', 'Aggressive']),
      ('Travis Head', 'BAT', 'Australia', true, 200, 'Batters', 92, {'m': 25, 'r': 772, 'sr': 173.1}, ['Powerplay Opener', 'Power Hitter']),
      ('Shreyas Iyer', 'BAT', 'India', false, 150, 'Batters', 88, {'m': 115, 'r': 3127, 'sr': 127.5}, ['Captain', 'Anchor']),
      ('Ruturaj Gaikwad', 'BAT', 'India', false, 150, 'Batters', 88, {'m': 66, 'r': 2380, 'sr': 136.9}, ['Powerplay Opener', 'Captain']),
      ('Rinku Singh', 'BAT', 'India', false, 100, 'Batters', 87, {'m': 46, 'r': 893, 'sr': 143.3}, ['Finisher', 'Clutch']),
      ('Tilak Varma', 'BAT', 'India', false, 100, 'Batters', 86, {'m': 38, 'r': 1156, 'sr': 146.3}, ['Accelerator', 'Left-Hander']),
      ('Abhishek Sharma', 'BAT', 'India', false, 100, 'Batters', 87, {'m': 63, 'r': 1377, 'sr': 155.2}, ['Powerplay Opener', 'Power Hitter']),
      ('David Miller', 'BAT', 'South Africa', true, 150, 'Batters', 86, {'m': 130, 'r': 2924, 'sr': 139.2}, ['Finisher', 'Power Hitter']),
      ('Sai Sudharsan', 'BAT', 'India', false, 75, 'Batters', 84, {'m': 25, 'r': 1034, 'sr': 139.2}, ['Anchor', 'Consistent']),
      ('Ravindra Jadeja', 'AR', 'India', false, 200, 'All-Rounders', 91, {'m': 240, 'r': 2959, 'w': 160}, ['Spinner', 'Finisher']),
      ('Andre Russell', 'AR', 'West Indies', true, 200, 'All-Rounders', 90, {'m': 127, 'r': 2484, 'w': 115}, ['Finisher', 'Power Hitter']),
      ('Sunil Narine', 'AR', 'West Indies', true, 150, 'All-Rounders', 91, {'m': 177, 'r': 1534, 'w': 180}, ['Spinner', 'Powerplay Opener']),
      ('Glenn Maxwell', 'AR', 'Australia', true, 150, 'All-Rounders', 86, {'m': 134, 'r': 2771, 'w': 37}, ['Power Hitter', 'Off-Spinner']),
      ('Axar Patel', 'AR', 'India', false, 150, 'All-Rounders', 88, {'m': 150, 'r': 1653, 'w': 123}, ['Spinner', 'Economy']),
      ('Cameron Green', 'AR', 'Australia', true, 150, 'All-Rounders', 85, {'m': 29, 'r': 707, 'w': 16}, ['Power Hitter', 'Pace AR']),
      ('Shivam Dube', 'AR', 'India', false, 100, 'All-Rounders', 86, {'m': 65, 'r': 1502, 'sr': 146.7}, ['Spin Basher', 'Finisher']),
      ('Nitish Kumar Reddy', 'AR', 'India', false, 75, 'All-Rounders', 83, {'m': 15, 'r': 303, 'sr': 142.9}, ['Emerging Star', 'Pace AR']),
      ('Sam Curran', 'AR', 'England', true, 150, 'All-Rounders', 83, {'m': 59, 'r': 883, 'w': 58}, ['Death Specialist', 'Swing']),
      ('Washington Sundar', 'AR', 'India', false, 75, 'All-Rounders', 82, {'m': 60, 'w': 37, 'econ': 7.54}, ['Spinner', 'Powerplay Bowler']),
      ('KL Rahul', 'WK', 'India', false, 200, 'Wicketkeepers', 89, {'m': 132, 'r': 4683, 'sr': 134.6}, ['Anchor', 'Powerplay Opener']),
      ('Sanju Samson', 'WK', 'India', false, 150, 'Wicketkeepers', 89, {'m': 168, 'r': 4419, 'sr': 138.9}, ['Power Hitter', 'Captain']),
      ('Heinrich Klaasen', 'WK', 'South Africa', true, 200, 'Wicketkeepers', 92, {'m': 35, 'r': 993, 'sr': 168.3}, ['Finisher', 'Spin Basher']),
      ('Nicholas Pooran', 'WK', 'West Indies', true, 150, 'Wicketkeepers', 90, {'m': 76, 'r': 1769, 'sr': 162.3}, ['Finisher', 'Power Hitter']),
      ('Ishan Kishan', 'WK', 'India', false, 150, 'Wicketkeepers', 85, {'m': 105, 'r': 2644, 'sr': 135.9}, ['Powerplay Opener', 'Left-Hander']),
      ('Phil Salt', 'WK', 'England', true, 100, 'Wicketkeepers', 85, {'m': 21, 'r': 653, 'sr': 175.5}, ['Powerplay Opener', 'Aggressive']),
      ('Mitchell Starc', 'BOWL', 'Australia', true, 200, 'Bowlers', 89, {'m': 41, 'w': 51, 'econ': 8.21}, ['Powerplay Bowler', 'Express Pace']),
      ('Trent Boult', 'BOWL', 'New Zealand', true, 150, 'Bowlers', 89, {'m': 104, 'w': 121, 'econ': 8.29}, ['Powerplay Bowler', 'Swing']),
      ('Mohammed Shami', 'BOWL', 'India', false, 150, 'Bowlers', 89, {'m': 110, 'w': 127, 'econ': 8.44}, ['Powerplay Bowler', 'Seam']),
      ('Arshdeep Singh', 'BOWL', 'India', false, 150, 'Bowlers', 88, {'m': 65, 'w': 76, 'econ': 9.03}, ['Death Specialist', 'Swing']),
      ('Kuldeep Yadav', 'BOWL', 'India', false, 150, 'Bowlers', 89, {'m': 84, 'w': 87, 'econ': 8.15}, ['Spinner', 'Wicket-Taker']),
      ('Yuzvendra Chahal', 'BOWL', 'India', false, 150, 'Bowlers', 87, {'m': 160, 'w': 205, 'econ': 7.84}, ['Spinner', 'Leg-Break']),
      ('Matheesha Pathirana', 'BOWL', 'Sri Lanka', true, 100, 'Bowlers', 87, {'m': 20, 'w': 34, 'econ': 7.88}, ['Death Specialist', 'Slinger']),
      ('Kagiso Rabada', 'BOWL', 'South Africa', true, 150, 'Bowlers', 87, {'m': 80, 'w': 117, 'econ': 8.48}, ['Death Specialist', 'Express Pace']),
      ('Varun Chakravarthy', 'BOWL', 'India', false, 100, 'Bowlers', 86, {'m': 71, 'w': 83, 'econ': 7.56}, ['Spinner', 'Mystery']),
      ('Josh Hazlewood', 'BOWL', 'Australia', true, 150, 'Bowlers', 88, {'m': 27, 'w': 35, 'econ': 8.06}, ['Powerplay Bowler', 'Line & Length']),
      ('Mohammed Siraj', 'BOWL', 'India', false, 100, 'Bowlers', 85, {'m': 93, 'w': 93, 'econ': 8.65}, ['Powerplay Bowler', 'Express Pace']),
      ('Ravi Bishnoi', 'BOWL', 'India', false, 75, 'Bowlers', 83, {'m': 66, 'w': 63, 'econ': 7.81}, ['Spinner', 'Googly']),
      ('Noor Ahmad', 'BOWL', 'Afghanistan', true, 75, 'Bowlers', 84, {'m': 23, 'w': 24, 'econ': 8.04}, ['Spinner', 'Wrist-Spin']),
      ('Harshit Rana', 'BOWL', 'India', false, 50, 'Bowlers', 81, {'m': 21, 'w': 25, 'econ': 9.08}, ['Death Specialist', 'Hit-The-Deck']),
    ];
    int i = 0;
    return specs.map((p) {
      i += 1;
      return AuctionPlayer(
        id: 'lp-$i',
        name: p.$1,
        role: p.$2,
        country: p.$3,
        overseas: p.$4,
        basePrice: p.$5,
        set: p.$6,
        rating: p.$7,
        stats: Map<String, dynamic>.from(p.$8),
        traits: List<String>.from(p.$9),
      );
    }).toList();
  }
}
