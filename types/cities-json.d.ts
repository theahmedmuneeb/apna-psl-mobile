declare module 'cities.json' {
  export type CityRecord = {
    name: string;
    lat: string;
    lng: string;
    country: string;
    admin1: string;
    admin2: string;
  };

  const cities: CityRecord[];
  export default cities;
}
