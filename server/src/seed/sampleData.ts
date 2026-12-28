import type { VendorCategory } from '../constants';

/** Password of every sample account. Sample accounts are never created in production. */
export const samplePassword = 'Demo@12345';

export const samplePlanners = [
  { name: 'Ananya Sharma', email: 'planner@eventcraft.local' },
  { name: 'Rohan Mehta', email: 'coplanner@eventcraft.local' },
];

export interface SampleVendor {
  key: string;
  ownerName: string;
  businessName: string;
  category: VendorCategory;
  description: string;
  services: string[];
  serviceArea: string[];
  priceRange: { min: number; max: number; unit: string };
  packages: { name: string; description: string; price: number }[];
  isPending?: boolean;
}

export const sampleVendors: SampleVendor[] = [
  {
    key: 'venue', ownerName: 'Vikram Rathore', businessName: 'Amber Courtyard', category: 'VENUE',
    description: 'A restored haveli with two lawns, a covered courtyard and 40 guest rooms.',
    services: ['Lawn', 'Covered courtyard', 'Guest rooms', 'Valet parking'], serviceArea: ['Jaipur'],
    priceRange: { min: 300_000, max: 900_000, unit: 'per event' },
    packages: [{ name: 'Four-day celebration', description: 'All lawns and 40 rooms', price: 520_000 }],
  },
  {
    key: 'caterer', ownerName: 'Farah Khan', businessName: 'Saffron Table Caterers', category: 'CATERING',
    description: 'Regional Indian menus with live counters. Separate vegetarian and Jain kitchens.',
    services: ['Vegetarian', 'Jain', 'Live counters', 'Dessert bar'], serviceArea: ['Jaipur', 'Udaipur', 'Delhi'],
    priceRange: { min: 900, max: 2200, unit: 'per plate' },
    packages: [
      { name: 'Classic', description: '28 dishes and two live counters', price: 1200 },
      { name: 'Royal', description: '45 dishes, five live counters and a dessert bar', price: 1900 },
    ],
  },
  {
    key: 'secondCaterer', ownerName: 'Harpreet Gill', businessName: 'Punjab Rasoi', category: 'CATERING',
    description: 'Hearty Punjabi food, tandoor on site and a team that has served 5,000 guests in one evening.',
    services: ['Vegetarian', 'Non-vegetarian', 'Tandoor'], serviceArea: ['Delhi', 'Chandigarh', 'Jaipur'],
    priceRange: { min: 700, max: 1600, unit: 'per plate' },
    packages: [{ name: 'Tandoor special', description: '30 dishes', price: 1000 }],
  },
  {
    key: 'photographer', ownerName: 'Neha Kapoor', businessName: 'Lotus Lens Studio', category: 'PHOTOGRAPHY',
    description: 'Candid wedding stories, delivered in four weeks with a printed album.',
    services: ['Candid', 'Traditional', 'Drone', 'Printed album'], serviceArea: ['Jaipur', 'Delhi', 'Mumbai'],
    priceRange: { min: 80_000, max: 250_000, unit: 'per event' },
    packages: [{ name: 'Full wedding', description: 'Two photographers for all ceremonies', price: 180_000 }],
  },
  {
    key: 'decorator', ownerName: 'Sameer Joshi', businessName: 'Marigold & Moss', category: 'DECORATION',
    description: 'Fresh flower mandaps, lighting and stage design. No plastic flowers.',
    services: ['Mandap', 'Lighting', 'Stage', 'Fresh flowers'], serviceArea: ['Jaipur', 'Udaipur'],
    priceRange: { min: 150_000, max: 600_000, unit: 'per event' },
    packages: [{ name: 'Floral mandap', description: 'Mandap, entrance and stage', price: 320_000 }],
  },
  {
    key: 'dj', ownerName: 'Kabir Anand', businessName: 'Dhol & Decks', category: 'DJ_MUSIC',
    description: 'DJ, live dhol players and a dance floor with its own lighting.',
    services: ['DJ', 'Live dhol', 'Dance floor'], serviceArea: ['Jaipur', 'Delhi', 'Gurugram'],
    priceRange: { min: 40_000, max: 120_000, unit: 'per evening' },
    packages: [{ name: 'Sangeet night', description: 'DJ, two dhol players and sound', price: 70_000 }],
  },
  {
    key: 'mehendi', ownerName: 'Rukhsar Ali', businessName: 'Henna by Rukhsar', category: 'MEHENDI',
    description: 'Bridal and guest mehendi with natural henna only.',
    services: ['Bridal mehendi', 'Guest mehendi'], serviceArea: ['Jaipur', 'Ajmer'],
    priceRange: { min: 11_000, max: 45_000, unit: 'per event' },
    packages: [{ name: 'Bride and 50 guests', description: 'Four artists', price: 28_000 }],
  },
  {
    key: 'makeup', ownerName: 'Ishita Roy', businessName: 'Glow Room by Ishita', category: 'MAKEUP',
    description: 'Bridal makeup and hair, including a trial session.',
    services: ['Bridal makeup', 'Hair styling', 'Family makeup'], serviceArea: ['Jaipur', 'Mumbai', 'Pune'],
    priceRange: { min: 15_000, max: 60_000, unit: 'per person' },
    packages: [{ name: 'Bridal look', description: 'Trial, makeup and hair', price: 35_000 }],
  },
  {
    key: 'pending', ownerName: 'Dev Malhotra', businessName: 'Royal Baraat Cars', category: 'TRANSPORT',
    description: 'Vintage cars and guest coaches with experienced drivers.',
    services: ['Vintage cars', 'Guest coaches'], serviceArea: ['Jaipur', 'Delhi'],
    priceRange: { min: 20_000, max: 150_000, unit: 'per day' }, packages: [], isPending: true,
  },
];

type GuestRow = [name: string, side: string, group: string, plusOnes: number, answer: string, meal?: string, note?: string];

export const sampleGuests: GuestRow[] = [
  ['Meera Sharma', 'BRIDE', 'Family', 1, 'ATTENDING', 'VEGETARIAN'],
  ['Rajesh Sharma', 'BRIDE', 'Family', 1, 'ATTENDING', 'VEGETARIAN', 'Low sugar'],
  ['Kavita Bhatia', 'BRIDE', 'Family', 2, 'ATTENDING', 'JAIN'],
  ['Aditi Rao', 'BRIDE', 'College friends', 1, 'ATTENDING', 'VEGAN'],
  ['Sneha Iyer', 'BRIDE', 'College friends', 0, 'ATTENDING', 'VEGETARIAN', 'Allergic to nuts'],
  ['Pooja Nair', 'BRIDE', 'College friends', 1, 'PENDING'],
  ['Tanvi Desai', 'BRIDE', 'Office', 0, 'DECLINED'],
  ['Farhan Sheikh', 'BRIDE', 'Office', 1, 'ATTENDING', 'NON_VEGETARIAN'],
  ['Sunita Patel', 'GROOM', 'Family', 1, 'ATTENDING', 'VEGETARIAN'],
  ['Mahesh Patel', 'GROOM', 'Family', 1, 'ATTENDING', 'JAIN'],
  ['Nikhil Patel', 'GROOM', 'Family', 2, 'ATTENDING', 'NON_VEGETARIAN'],
  ['Arjun Verma', 'GROOM', 'School friends', 1, 'PENDING'],
  ['Kunal Shah', 'GROOM', 'School friends', 0, 'ATTENDING', 'NON_VEGETARIAN'],
  ['Zara Dsouza', 'GROOM', 'Office', 1, 'PENDING'],
  ['Imran Qureshi', 'GROOM', 'Office', 0, 'DECLINED'],
  ['Lakshmi Menon', 'BOTH', 'Neighbours', 1, 'ATTENDING', 'VEGETARIAN'],
  ['George Thomas', 'BOTH', 'Neighbours', 1, 'PENDING'],
  ['Simran Kaur', 'BOTH', 'Neighbours', 0, 'ATTENDING', 'VEGETARIAN'],
];

export const sampleTables = [
  { name: 'Bride family', capacity: 8 },
  { name: 'Groom family', capacity: 8 },
  { name: 'College friends', capacity: 6 },
  { name: 'Neighbours', capacity: 6 },
];

export const sampleReviews = [
  { vendorKey: 'caterer', price: 240_000, rating: 5, comment: 'Every guest asked who the caterer was. The Jain counter was a lovely touch.' },
  { vendorKey: 'photographer', price: 150_000, rating: 4, comment: 'Beautiful candid pictures. The album came one week later than planned.' },
  { vendorKey: 'dj', price: 60_000, rating: 5, comment: 'The dance floor was full until midnight.' },
];
