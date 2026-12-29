import '../models/auction_models.dart';

class IplPreset {
  static List<AuctionTeam> buildTeams({int purse = 10000}) {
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
      ('Virat Kohli', 'BAT', 'India', false, 200, 'Marquee', 96),
      ('Jasprit Bumrah', 'BOWL', 'India', false, 200, 'Marquee', 97),
      ('Rohit Sharma', 'BAT', 'India', false, 200, 'Marquee', 93),
      ('MS Dhoni', 'WK', 'India', false, 200, 'Marquee', 91),
      ('Hardik Pandya', 'AR', 'India', false, 200, 'Marquee', 92),
      ('Rashid Khan', 'BOWL', 'Afghanistan', true, 200, 'Marquee', 95),
      ('Pat Cummins', 'BOWL', 'Australia', true, 200, 'Marquee', 92),
      ('Jos Buttler', 'WK', 'England', true, 200, 'Marquee', 93),
      ('Rishabh Pant', 'WK', 'India', false, 200, 'Marquee', 92),
      ('Suryakumar Yadav', 'BAT', 'India', false, 200, 'Marquee', 95),
      ('Shubman Gill', 'BAT', 'India', false, 150, 'Batters', 90),
      ('Yashasvi Jaiswal', 'BAT', 'India', false, 150, 'Batters', 89),
      ('Travis Head', 'BAT', 'Australia', true, 200, 'Batters', 92),
      ('Shreyas Iyer', 'BAT', 'India', false, 150, 'Batters', 88),
      ('Ruturaj Gaikwad', 'BAT', 'India', false, 150, 'Batters', 88),
      ('Rinku Singh', 'BAT', 'India', false, 100, 'Batters', 87),
      ('Tilak Varma', 'BAT', 'India', false, 100, 'Batters', 86),
      ('Abhishek Sharma', 'BAT', 'India', false, 100, 'Batters', 87),
      ('David Miller', 'BAT', 'South Africa', true, 150, 'Batters', 86),
      ('Sai Sudharsan', 'BAT', 'India', false, 75, 'Batters', 84),
      ('Ravindra Jadeja', 'AR', 'India', false, 200, 'All-Rounders', 91),
      ('Andre Russell', 'AR', 'West Indies', true, 200, 'All-Rounders', 90),
      ('Sunil Narine', 'AR', 'West Indies', true, 150, 'All-Rounders', 91),
      ('Glenn Maxwell', 'AR', 'Australia', true, 150, 'All-Rounders', 86),
      ('Axar Patel', 'AR', 'India', false, 150, 'All-Rounders', 88),
      ('Cameron Green', 'AR', 'Australia', true, 150, 'All-Rounders', 85),
      ('Shivam Dube', 'AR', 'India', false, 100, 'All-Rounders', 86),
      ('Nitish Kumar Reddy', 'AR', 'India', false, 75, 'All-Rounders', 83),
      ('Sam Curran', 'AR', 'England', true, 150, 'All-Rounders', 83),
      ('Washington Sundar', 'AR', 'India', false, 75, 'All-Rounders', 82),
      ('KL Rahul', 'WK', 'India', false, 200, 'Wicketkeepers', 89),
      ('Sanju Samson', 'WK', 'India', false, 150, 'Wicketkeepers', 89),
      ('Heinrich Klaasen', 'WK', 'South Africa', true, 200, 'Wicketkeepers', 92),
      ('Nicholas Pooran', 'WK', 'West Indies', true, 150, 'Wicketkeepers', 90),
      ('Ishan Kishan', 'WK', 'India', false, 150, 'Wicketkeepers', 85),
      ('Phil Salt', 'WK', 'England', true, 100, 'Wicketkeepers', 85),
      ('Mitchell Starc', 'BOWL', 'Australia', true, 200, 'Bowlers', 89),
      ('Trent Boult', 'BOWL', 'New Zealand', true, 150, 'Bowlers', 89),
      ('Mohammed Shami', 'BOWL', 'India', false, 150, 'Bowlers', 89),
      ('Arshdeep Singh', 'BOWL', 'India', false, 150, 'Bowlers', 88),
      ('Kuldeep Yadav', 'BOWL', 'India', false, 150, 'Bowlers', 89),
      ('Yuzvendra Chahal', 'BOWL', 'India', false, 150, 'Bowlers', 87),
      ('Matheesha Pathirana', 'BOWL', 'Sri Lanka', true, 100, 'Bowlers', 87),
      ('Kagiso Rabada', 'BOWL', 'South Africa', true, 150, 'Bowlers', 87),
      ('Varun Chakravarthy', 'BOWL', 'India', false, 100, 'Bowlers', 86),
      ('Josh Hazlewood', 'BOWL', 'Australia', true, 150, 'Bowlers', 88),
      ('Mohammed Siraj', 'BOWL', 'India', false, 100, 'Bowlers', 85),
      ('Ravi Bishnoi', 'BOWL', 'India', false, 75, 'Bowlers', 83),
      ('Noor Ahmad', 'BOWL', 'Afghanistan', true, 75, 'Bowlers', 84),
      ('Harshit Rana', 'BOWL', 'India', false, 50, 'Bowlers', 81),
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
      );
    }).toList();
  }
}
