import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a product title'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please add a product description'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Please specify the selling price'],
      min: [0, 'Price must be positive'],
    },
    originalPrice: {
      type: Number,
      default: 0,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Please select a category'],
    },
    condition: {
      type: String,
      required: [true, 'Please specify condition'],
      enum: ['Brand New', 'Like New', 'Gently Used', 'Vintage', 'Fair'],
      default: 'Gently Used',
    },
    images: {
      type: [String],
      required: [true, 'Please provide at least one image'],
      validate: [
        (val) => val.length > 0,
        'Please upload at least one product photo',
      ],
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['available', 'reserved', 'sold'],
      default: 'available',
    },
    size: {
      type: String,
      default: 'Free Size',
    },
    brand: {
      type: String,
      default: 'Vintage / Unbranded',
    },
    tags: [String],
    location: {
      city: { type: String, default: 'Kathmandu' },
      state: { type: String, default: 'Bagmati' },
    },
    views: {
      type: Number,
      default: 0,
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for discount percentage
productSchema.virtual('discountPercentage').get(function () {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  }
  return 0;
});

const Product = mongoose.model('Product', productSchema);
export default Product;

