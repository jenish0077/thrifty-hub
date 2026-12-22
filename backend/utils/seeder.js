import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import connectDB from '../config/db.js';

dotenv.config();

const sampleCategories = [
  {
    name: 'Vintage Jackets & Outerwear',
    slug: 'jackets',
    icon: 'Sparkles',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80',
    description: 'Leather, denim, trench coats, bombers, and utility workwear.',
  },
  {
    name: 'Denim & Pants',
    slug: 'denim',
    icon: 'Sparkles',
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=80',
    description: 'Pre-loved vintage 501s, carpenter pants, flares, and corduroys.',
  },
  {
    name: 'Rare Sneakers & Boots',
    slug: 'footwear',
    icon: 'Sparkles',
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=600&q=80',
    description: 'Retro runners, Doc Martens, Western boots, and beaters.',
  },
  {
    name: 'Graphic Tees & Sweatshirts',
    slug: 'tees',
    icon: 'Sparkles',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80',
    description: 'Single stitch band tees, college crewnecks, and 90s nostalgia.',
  },
];

const seedData = async () => {
  try {
    await connectDB();

    console.log('Clearing existing categories and demo products...');
    await Category.deleteMany();
    await Product.deleteMany();

    // Check or create demo user
    let demoUser = await User.findOne({ email: 'demo@thriftyhub.com' });
    if (!demoUser) {
      demoUser = await User.create({
        name: 'Alex Vintage',
        email: 'demo@thriftyhub.com',
        password: 'password123',
        role: 'seller',
        bio: 'Curating 80s & 90s Americana streetwear and workwear in NYC.',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      });
      console.log('Created demo seller user: demo@thriftyhub.com (password: password123)');
    }

    const createdCategories = await Category.insertMany(sampleCategories);
    console.log(`Created ${createdCategories.length} categories.`);

    const sampleProducts = [
      {
        title: 'Vintage 90s Carhartt Detroit Duck Canvas Jacket',
        description: 'Authentic 90s Detroit jacket with blanket lining. Beautifully worn-in canvas with natural patina and distress. Corduroy collar intact.',
        price: 2800,
        originalPrice: 7500,
        category: createdCategories[0]._id,
        condition: 'Vintage',
        brand: 'Carhartt',
        size: 'L',
        images: ['https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80'],
        seller: demoUser._id,
        status: 'available',
        tags: ['workwear', 'carhartt', 'vintage', '90s'],
        location: { city: 'Kathmandu', state: 'Bagmati' },
      },
      {
        title: 'Original 1985 Leather Bomber Aviator Jacket',
        description: 'Heavyweight brown distressed cowhide leather. Talon brass zippers, shearling-style collar, ribbed cuffs. Exceptional warmth.',
        price: 4500,
        originalPrice: 12000,
        category: createdCategories[0]._id,
        condition: 'Vintage',
        brand: 'Schott N.Y.C.',
        size: 'XL',
        images: ['https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=800&q=80'],
        seller: demoUser._id,
        status: 'available',
        tags: ['leather', 'bomber', 'vintage', 'aviator'],
        location: { city: 'Pokhara', state: 'Gandaki' },
      },
      {
        title: 'Vintage Made-in-USA Levi’s 501 Button Fly Jeans',
        description: 'Light wash stonewashed Levi’s 501 straight cut. Mid-90s USA production. Genuine whiskering and hem fraying.',
        price: 1500,
        originalPrice: 3800,
        category: createdCategories[1]._id,
        condition: 'Gently Used',
        brand: "Levi's",
        size: '32/30',
        images: ['https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80'],
        seller: demoUser._id,
        status: 'available',
        tags: ['denim', 'levis', '501', 'stonewash'],
        location: { city: 'Lalitpur', state: 'Bagmati' },
      },
      {
        title: 'Retro Oversized Wool Knit Cable Cardigan',
        description: 'Heavy 100% pure wool hand-knit cardigan with marbled wooden buttons. Super cozy winter staple in oatmeal cream.',
        price: 1100,
        originalPrice: 2800,
        category: createdCategories[0]._id,
        condition: 'Like New',
        brand: 'Handmade Vintage',
        size: 'M',
        images: ['https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80'],
        seller: demoUser._id,
        status: 'available',
        tags: ['knit', 'cardigan', 'wool', 'cozy'],
        location: { city: 'Bhaktapur', state: 'Bagmati' },
      },
    ];

    await Product.insertMany(sampleProducts);
    console.log(`Seeded ${sampleProducts.length} thrift products successfully!`);

    process.exit(0);
  } catch (err) {
    console.error('Seeder Error:', err);
    process.exit(1);
  }
};

seedData();

