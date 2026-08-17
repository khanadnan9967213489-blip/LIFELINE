/**
 * LifeLine — real transfusion-compatibility rules.
 * Used for request matching, SOS broadcasts, and "who I can donate to".
 */
const Compatibility = {
  /** recipientGroup -> donor groups that can safely give TO them */
  canReceiveFrom: {
    'O-':  ['O-'],
    'O+':  ['O+', 'O-'],
    'A-':  ['A-', 'O-'],
    'A+':  ['A+', 'A-', 'O+', 'O-'],
    'B-':  ['B-', 'O-'],
    'B+':  ['B+', 'B-', 'O+', 'O-'],
    'AB-': ['AB-', 'A-', 'B-', 'O-'],
    'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'], // universal recipient
  },

  /** Can a donor of group `donorGroup` give to `recipientGroup`? */
  canDonate(donorGroup, recipientGroup) {
    return (this.canReceiveFrom[recipientGroup] || []).includes(donorGroup);
  },

  /** Groups a donor can give TO (the reverse lookup). */
  canDonateTo(donorGroup) {
    return Object.keys(this.canReceiveFrom).filter(g =>
      this.canReceiveFrom[g].includes(donorGroup)
    );
  },

  /** Rank donor matches for a request: exact match first, then rarer groups. */
  rankDonors(donors, recipientGroup) {
    return donors
      .filter(d => this.canDonate(d.bloodGroup, recipientGroup))
      .sort((a, b) => {
        const scoreA = a.bloodGroup === recipientGroup ? 0 : 1;
        const scoreB = b.bloodGroup === recipientGroup ? 0 : 1;
        return scoreA - scoreB || (b.donationCount || 0) - (a.donationCount || 0);
      });
  },
};
