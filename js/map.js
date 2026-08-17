/**
 * LifeLine — Google Maps integration (no API key needed).
 * Uses Google Maps deep links for directions + place viewing.
 */
const MapUtil = {
  /**
   * Open turn-by-turn directions from the user's current location
   * to the given coordinates. Works on mobile app + desktop web.
   */
  directionsUrl(lat, lng, label) {
    const dest = label
      ? encodeURIComponent(`${lat},${lng}`)
      : `${lat},${lng}`;
    return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
  },

  openDirections(lat, lng) {
    window.open(this.directionsUrl(lat, lng), '_blank');
  },

  /** Url to just view a place on the map. */
  placeUrl(name, area) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ' ' + area + ' Mumbai')}`;
  },

  /** Haversine distance in km between two coordinates. */
  distanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371, toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },

  /** Get user's location, returns a Promise resolving {lat,lng} or null. */
  getLocation() {
    return new Promise(resolve => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { timeout: 8000 }
      );
    });
  },
};
