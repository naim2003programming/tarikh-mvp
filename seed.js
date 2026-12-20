require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const User = require('./models/User');
const Photo = require('./models/Photo');
const Order = require('./models/Order');

const makeHash = (str) => crypto.createHash('sha256').update(str).digest('hex').slice(0, 16);

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB Atlas!');

    await Promise.all([User.deleteMany({}), Photo.deleteMany({}), Order.deleteMany({})]);

    const passHash = await bcrypt.hash('123456', 10);

    const [admin, proArtist, basicArtist, customer] = await User.create([
      {
        name: 'Md Omar Faruk Naim (Admin)',
        email: 'admin@tarikh.com',
        phone: '+8801700000001',
        password: passHash,
        role: 'admin',
        isApproved: true
      },
      {
        name: 'Tanvir Ahmed',
        email: 'pro@tarikh.com',
        phone: '+8801811223344',
        password: passHash,
        role: 'photographer',
        isApproved: true,
        photographerDetails: {
          tier: 'Pro',
          badge: 'Verified Pro',
          portfolioSlug: 'tanvir-ahmed',
          totalEarnings: 38500,
          totalPrintsSold: 1284
        }
      },
      {
        name: 'Nusrat Jahan',
        email: 'basic@tarikh.com',
        phone: '+8801911223355',
        password: passHash,
        role: 'photographer',
        isApproved: false,
        photographerDetails: {
          tier: 'Basic',
          badge: 'Pending Phone Verification',
          portfolioSlug: 'nusrat-jahan',
          totalEarnings: 0,
          totalPrintsSold: 0
        }
      },
      {
        name: 'Eastern Bank Procurement',
        email: 'buyer@tarikh.com',
        phone: '+8801611223366',
        password: passHash,
        role: 'customer',
        isApproved: true
      }
    ]);

    const photos = await Photo.create([
      {
        title: 'Misty Morning at Kaptai Lake',
        story: 'Wooden boats drifting across emerald waters in Rangamati at dawn.',
        location: 'Kaptai Lake, Chattogram',
        photographerId: proArtist._id,
        category: 'Nature',
        imageUrl: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=600&q=70',
        price: 650,
        royaltyPerUnit: 55,
        salesCount: 540,
        approvalStatus: 'Approved',
        mediaMetrics: { originalKB: 2420, webpKB: 318, savedPercent: 86.9, provenanceHash: makeHash('kaptai-lake-pro') }
      },
      {
        title: 'Terracotta Arches of Bagha Heritage',
        story: 'Centuries-old Bengal Islamic brickwork illuminated by golden afternoon light.',
        location: 'Rajshahi, Bangladesh',
        photographerId: proArtist._id,
        category: 'Heritage',
        imageUrl: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=600&q=70',
        price: 700,
        royaltyPerUnit: 60,
        salesCount: 420,
        approvalStatus: 'Approved',
        mediaMetrics: { originalKB: 1980, webpKB: 274, savedPercent: 86.2, provenanceHash: makeHash('terracotta-heritage') }
      },
      {
        title: 'Crimson Sunset Over Padma Char',
        story: 'A lone drongo silhouetted against the monsoon sunset.',
        location: 'Padma River, Bangladesh',
        photographerId: proArtist._id,
        category: 'Wildlife',
        imageUrl: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1200&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=600&q=70',
        price: 550,
        royaltyPerUnit: 45,
        salesCount: 310,
        approvalStatus: 'Approved',
        mediaMetrics: { originalKB: 1750, webpKB: 245, savedPercent: 86.0, provenanceHash: makeHash('padma-sunset') }
      },
      {
        title: 'Chattogram Port Dusk Skyline',
        story: 'Urban trade lights reflecting over Karnaphuli waters.',
        location: 'Chattogram, Bangladesh',
        photographerId: proArtist._id,
        category: 'Cityscapes',
        imageUrl: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=600&q=70',
        price: 600,
        royaltyPerUnit: 50,
        salesCount: 280,
        approvalStatus: 'Approved',
        mediaMetrics: { originalKB: 2150, webpKB: 310, savedPercent: 85.6, provenanceHash: makeHash('ctg-skyline') }
      },
      {
        title: 'University Brick Courtyard at Twilight',
        story: 'Evening walk across red-brick academic corridors.',
        location: 'Chattogram Campus',
        photographerId: proArtist._id,
        category: 'Campus',
        imageUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=70',
        price: 500,
        royaltyPerUnit: 40,
        salesCount: 195,
        approvalStatus: 'Approved',
        mediaMetrics: { originalKB: 1640, webpKB: 240, savedPercent: 85.4, provenanceHash: makeHash('campus-twilight') }
      },
      {
        title: 'Sylhet Tea Valley Dawn (Pending Review)',
        story: 'Early fog rolling through terraced green tea gardens.',
        location: 'Sreemangal, Sylhet',
        photographerId: basicArtist._id,
        category: 'Nature',
        imageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
        thumbnailUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=600&q=70',
        price: 450,
        royaltyPerUnit: 35,
        salesCount: 0,
        approvalStatus: 'Pending',
        mediaMetrics: { originalKB: 1890, webpKB: 280, savedPercent: 85.2, provenanceHash: makeHash('sylhet-tea-pending') }
      }
    ]);

    await Order.create([
      {
        orderCode: 'TRK-2026-0842',
        buyerId: customer._id,
        photoId: photos[0]._id,
        photoTitle: photos[0].title,
        pillar: 'Corporate & Healthcare',
        layoutMode: '12-Monthly',
        calendarLanguage: 'Hybrid',
        quantity: 10000,
        unitPrice: 165,
        totalAmount: 1650000,
        artistRoyaltyPaid: 25000,
        branding: {
          orgName: 'Eastern Bank PLC',
          slogan: 'Simple Math — Celebrating Local Art',
          department: 'Corporate Branding',
          emergencyHotline: '16230',
          doctorQrUrl: 'https://tarikh.app/book/ebl-branch'
        },
        status: 'In Printing',
        statusTimeline: [
          { stage: 'Pending Approval', updatedAt: new Date(Date.now() - 86400000 * 2) },
          { stage: 'In Printing', updatedAt: new Date(Date.now() - 86400000) }
        ]
      },
      {
        orderCode: 'TRK-2026-0915',
        buyerId: customer._id,
        photoId: photos[1]._id,
        photoTitle: photos[1].title,
        pillar: 'Corporate & Healthcare',
        layoutMode: '12-Monthly',
        calendarLanguage: 'Bangla',
        quantity: 2500,
        unitPrice: 195,
        totalAmount: 487500,
        artistRoyaltyPaid: 13500,
        branding: {
          orgName: 'Chattogram Care Hospital',
          slogan: '365 Days of Compassionate Care',
          department: 'Cardiology & ICU',
          emergencyHotline: '10678',
          doctorQrUrl: 'https://tarikh.app/appointments/cardiology'
        },
        status: 'Out for Delivery',
        statusTimeline: [
          { stage: 'Pending Approval', updatedAt: new Date(Date.now() - 86400000 * 4) },
          { stage: 'In Printing', updatedAt: new Date(Date.now() - 86400000 * 2) },
          { stage: 'Out for Delivery', updatedAt: new Date() }
        ]
      }
    ]);

    console.log('✅ Seeded Users (4), Photos (6), Orders (2) successfully!');
    console.log('👉 Demo Logins (Password: 123456):');
    console.log('   Admin:        admin@tarikh.com');
    console.log('   Pro Artist:   pro@tarikh.com');
    console.log('   Basic Artist: basic@tarikh.com (Unverified)');
    console.log('   Buyer:        buyer@tarikh.com');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed Error:', err.message);
    process.exit(1);
  }
}

seed();