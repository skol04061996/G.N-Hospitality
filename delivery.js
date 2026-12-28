/* Interactive Menu & Direct Delivery Ordering System — Cloud IX & Navras (G.N Hospitality Services) */

const ORDER_STORAGE_KEY = "gnh_site_orders_v1";
const CART_STORAGE_KEY = "gnh_site_cart_v1";
const FREE_DELIVERY_THRESHOLD = 350;
const DELIVERY_FEE_UNDER_THRESHOLD = 50;
const PACKAGING_RATE_BY_OUTLET = { cloud9: 10, navras: 7 };
const PAYMENT_METHOD_LABEL = "QR / UPI Payment Only";

const OUTLET_CATALOGS = {
  cloud9: {
    key: "cloud9",
    name: "Cloud 9",
    brandTitle: "Cloud IX Restaurant & Silver Lining Bar",
    tagline: "Good Food Brings People Together · Eat Good Feel Good",
    note: "Fresh Ingredients · Great Taste · Catering & Party Orders Available · +5% GST Applicable",
    categories: [
      {
        id: "c9-tandoor",
        name: "Starters (Tandoor)",
        items: [
          { id: "c9-t1", name: "Bhatti Ka Murgh", tag: "Chef's Special", price: 299, diet: "nonveg" },
          { id: "c9-t2", name: "Chicken Kali Mirch", price: 329, diet: "nonveg" },
          { id: "c9-t3", name: "Chicken Tikka", price: 299, diet: "nonveg" },
          { id: "c9-t4", name: "Dahi Ke Sholey", price: 249, diet: "veg" },
          { id: "c9-t5", name: "Cinnamon Pineapple", tag: "Chef's Special", price: 189, diet: "veg" },
          { id: "c9-t6", name: "Kasturi Murgh Tikka", price: 299, diet: "nonveg" },
          { id: "c9-t7", name: "Paneer Tikka", price: 249, diet: "veg" }
        ]
      },
      {
        id: "c9-chinese-starters",
        name: "Starters (Chinese)",
        items: [
          { id: "c9-cs1", name: "Chicken Lemon Coriander", price: 249, diet: "nonveg" },
          { id: "c9-cs2", name: "Chicken 65", price: 249, diet: "nonveg" },
          { id: "c9-cs3", name: "Chilli Chicken", price: 249, diet: "nonveg" },
          { id: "c9-cs4", name: "Chicken Salt & Pepper", price: 249, diet: "nonveg" },
          { id: "c9-cs5", name: "Lak Me Kai Chicken", price: 249, diet: "nonveg" },
          { id: "c9-cs6", name: "Crispy Chilli Babycorn", price: 189, diet: "veg" },
          { id: "c9-cs7", name: "Mushroom Chilli", price: 249, diet: "veg" },
          { id: "c9-cs8", name: "Mushroom Manchurian", price: 249, diet: "veg" },
          { id: "c9-cs9", name: "Crispy Corn Salad", price: 169, diet: "veg" },
          { id: "c9-cs10", name: "American Corn", price: 149, diet: "veg" },
          { id: "c9-cs11", name: "Cajun Potato", tag: "Chef's Special", price: 169, diet: "veg" },
          { id: "c9-cs12", name: "Garlic Kabuli Chana Fry", price: 129, diet: "veg" },
          { id: "c9-cs13", name: "Peanut Masala", price: 139, diet: "veg" },
          { id: "c9-cs14", name: "Roasted Pappad", price: 40, diet: "veg" },
          { id: "c9-cs15", name: "Masala Pappad", price: 50, diet: "veg" }
        ]
      },
      {
        id: "c9-soup",
        name: "Soup",
        items: [
          { id: "c9-sp1", name: "Veg Sweet Corn Soup", price: 160, diet: "veg" },
          { id: "c9-sp2", name: "Veg Hot & Sour Soup", price: 160, diet: "veg" },
          { id: "c9-sp3", name: "Lemon Coriander Soup", price: 160, diet: "veg" },
          { id: "c9-sp4", name: "Chicken Sweet Corn Soup", price: 180, diet: "nonveg" },
          { id: "c9-sp5", name: "Chicken Hot & Sour Soup", price: 180, diet: "nonveg" },
          { id: "c9-sp6", name: "Chicken Lung Fung Soup", price: 180, diet: "nonveg" }
        ]
      },
      {
        id: "c9-gravy-chinese",
        name: "Gravy (Chinese)",
        items: [
          { id: "c9-gc1", name: "Paneer Chilli", price: 249, diet: "veg" },
          { id: "c9-gc2", name: "Paneer Manchurian", price: 249, diet: "veg" },
          { id: "c9-gc3", name: "Mushroom Chilli (Gravy)", price: 249, diet: "veg" },
          { id: "c9-gc4", name: "Mushroom Manchurian (Gravy)", price: 249, diet: "veg" }
        ]
      },
      {
        id: "c9-main",
        name: "Main Course (Rice & Noodles)",
        items: [
          {
            id: "c9-mc1",
            name: "Fried Rice",
            diet: "mixed",
            variants: [
              { label: "Veg", price: 169, diet: "veg" },
              { label: "Egg", price: 179, diet: "egg" },
              { label: "Chicken", price: 199, diet: "nonveg" },
              { label: "Mixed", price: 219, diet: "nonveg" }
            ]
          },
          {
            id: "c9-mc2",
            name: "Noodles",
            diet: "mixed",
            variants: [
              { label: "Veg", price: 149, diet: "veg" },
              { label: "Egg", price: 179, diet: "egg" },
              { label: "Chicken", price: 189, diet: "nonveg" },
              { label: "Mixed", price: 199, diet: "nonveg" }
            ]
          },
          { id: "c9-mc3", name: "Steamed Rice (Basmati)", price: 129, diet: "veg" },
          { id: "c9-mc4", name: "Peas Pulao", price: 139, diet: "veg" },
          {
            id: "c9-mc5",
            name: "Burnt Garlic / Schezwan Rice & Noodles",
            diet: "mixed",
            variants: [
              { label: "Veg", price: 189, diet: "veg" },
              { label: "Egg", price: 199, diet: "egg" },
              { label: "Chicken", price: 219, diet: "nonveg" },
              { label: "Mixed", price: 239, diet: "nonveg" }
            ]
          }
        ]
      },
      {
        id: "c9-gravy-indian",
        name: "Gravy (Indian)",
        items: [
          { id: "c9-gi1", name: "Dal Fry", price: 169, diet: "veg" },
          { id: "c9-gi2", name: "Paneer Lababdar", price: 249, diet: "veg" },
          { id: "c9-gi3", name: "Kadai Paneer", price: 249, diet: "veg" },
          { id: "c9-gi4", name: "Paneer Butter Masala", price: 249, diet: "veg" },
          { id: "c9-gi5", name: "Paneer Do Pyaza", price: 249, diet: "veg" },
          { id: "c9-gi6", name: "Matar Paneer", price: 249, diet: "veg" },
          { id: "c9-gi7", name: "Mushroom Masala", price: 269, diet: "veg" },
          { id: "c9-gi8", name: "Matar Mushroom", price: 269, diet: "veg" },
          { id: "c9-gi9", name: "Mushroom Do Pyaza", price: 269, diet: "veg" },
          { id: "c9-gi10", name: "Chicken Maharani", tag: "Chef's Special", price: 289, diet: "nonveg" },
          { id: "c9-gi11", name: "Chicken Lababdar", price: 289, diet: "nonveg" },
          { id: "c9-gi12", name: "Chicken Butter Masala", price: 319, diet: "nonveg" },
          { id: "c9-gi13", name: "Chicken Bharta", price: 319, diet: "nonveg" }
        ]
      },
      {
        id: "c9-breads",
        name: "Breads",
        noPacking: true,
        items: [
          { id: "c9-br1", name: "Plain Tandoori Roti", price: 25, diet: "veg" },
          { id: "c9-br2", name: "Butter Tandoori Roti", price: 35, diet: "veg" }
        ]
      },
      {
        id: "c9-naan",
        name: "Naan",
        noPacking: true,
        items: [
          { id: "c9-na1", name: "Plain Naan", price: 35, diet: "veg" },
          { id: "c9-na2", name: "Butter Naan", price: 45, diet: "veg" },
          { id: "c9-na3", name: "Garlic Naan", price: 60, diet: "veg" },
          { id: "c9-na4", name: "Garlic Butter Naan", price: 70, diet: "veg" },
          { id: "c9-na5", name: "Cheese Naan", price: 80, diet: "veg" },
          { id: "c9-na6", name: "Cheese Garlic Naan", price: 90, diet: "veg" }
        ]
      },
      {
        id: "c9-salad",
        name: "Salad",
        items: [
          { id: "c9-sa1", name: "Green Salad", price: 89, diet: "veg" },
          { id: "c9-sa2", name: "Onion Salad", price: 70, diet: "veg" }
        ]
      },
      {
        id: "c9-mocktail",
        name: "Mocktail",
        items: [
          { id: "c9-mk1", name: "Pina Colada", price: 149, diet: "veg" },
          { id: "c9-mk2", name: "Mango Passion Cooler", price: 149, diet: "veg" },
          { id: "c9-mk3", name: "Blue Lagoon", price: 149, diet: "veg" },
          { id: "c9-mk4", name: "Virgin Mojito", price: 149, diet: "veg" }
        ]
      },
      {
        id: "c9-cocktail",
        name: "Cocktail (Dine-In Bar Only)",
        items: [
          { id: "c9-ck1", name: "Sex On The Beach", price: 199, diet: "veg", barOnly: true },
          { id: "c9-ck2", name: "Balle Balle", price: 199, diet: "veg", barOnly: true },
          { id: "c9-ck3", name: "Whisky Sour", price: 199, diet: "veg", barOnly: true },
          { id: "c9-ck4", name: "Screw Driver", price: 199, diet: "veg", barOnly: true }
        ]
      }
    ]
  },

  navras: {
    key: "navras",
    name: "Navras",
    brandTitle: "Navras Restaurant & Catering (नवरस)",
    tagline: "Good Food Brings People Together · Good Food Good Mood",
    note: "Fresh Ingredients · Great Taste · Catering & Delivery Available · +5% GST Applicable",
    categories: [
      {
        id: "nv-soup",
        name: "Soup",
        items: [
          { id: "nv-sp1", name: "CK Sweet Corn Soup", price: 99, diet: "nonveg" },
          { id: "nv-sp2", name: "CK Hot & Sour Soup", price: 99, diet: "nonveg" },
          { id: "nv-sp3", name: "CK Manchow Soup", price: 99, diet: "nonveg" },
          { id: "nv-sp4", name: "Veg Sweet Corn Soup", price: 99, diet: "veg" },
          { id: "nv-sp5", name: "Veg Manchow Soup", price: 89, diet: "veg" },
          { id: "nv-sp6", name: "CK Lung Fung Soup", price: 109, diet: "nonveg" }
        ]
      },
      {
        id: "nv-veg-starters",
        name: "Veg Starters",
        items: [
          { id: "nv-vs1", name: "Paneer 65", price: 190, diet: "veg" },
          { id: "nv-vs2", name: "Paneer Chilli", price: 190, diet: "veg" },
          { id: "nv-vs3", name: "Mushroom Chilli", price: 180, diet: "veg" },
          { id: "nv-vs4", name: "Mushroom Salt & Pepper", price: 130, diet: "veg" },
          { id: "nv-vs5", name: "Honey Chilli Potato", price: 140, diet: "veg" },
          { id: "nv-vs6", name: "Veg Manchurian", price: 140, diet: "veg" },
          { id: "nv-vs7", name: "Cajun Potato", price: 139, diet: "veg" },
          { id: "nv-vs8", name: "French Fries", price: 89, diet: "veg" },
          { id: "nv-vs9", name: "Masala Papad", price: 50, diet: "veg" },
          { id: "nv-vs10", name: "Fry Papad", price: 40, diet: "veg" },
          { id: "nv-vs11", name: "Roasted Papad", price: 30, diet: "veg" },
          { id: "nv-vs12", name: "Garlic Kabuli Chana", price: 159, diet: "veg" },
          { id: "nv-vs13", name: "Crispy Chilli Baby Corn", price: 180, diet: "veg" },
          { id: "nv-vs14", name: "Peanut Masala", price: 99, diet: "veg" }
        ]
      },
      {
        id: "nv-nonveg-starters",
        name: "Non-Veg Starters",
        items: [
          { id: "nv-nvs1", name: "Chilli Chicken", price: 209, diet: "nonveg" },
          { id: "nv-nvs2", name: "Chicken 65", price: 209, diet: "nonveg" },
          { id: "nv-nvs3", name: "Chicken Hot Garlic", price: 209, diet: "nonveg" },
          { id: "nv-nvs4", name: "Fish Finger", price: 289, diet: "nonveg" },
          { id: "nv-nvs5", name: "Fish Chilli", price: 289, diet: "nonveg" },
          { id: "nv-nvs6", name: "Fish Salt & Pepper", price: 289, diet: "nonveg" }
        ]
      },
      {
        id: "nv-tandoori-nonveg",
        name: "Tandoori (Non-Veg)",
        items: [
          { id: "nv-tnv1", name: "Tandoori Chicken (Full)", price: 399, diet: "nonveg" },
          { id: "nv-tnv2", name: "Tandoori Chicken (Half)", price: 209, diet: "nonveg" },
          { id: "nv-tnv3", name: "Chicken Reshmi Kebab", price: 279, diet: "nonveg" },
          { id: "nv-tnv4", name: "Chicken Kali Mirch", price: 279, diet: "nonveg" },
          { id: "nv-tnv5", name: "Chicken Tikka", price: 279, diet: "nonveg" }
        ]
      },
      {
        id: "nv-tandoori-veg",
        name: "Tandoori (Veg)",
        items: [
          { id: "nv-tv1", name: "Paneer Tikka", price: 229, diet: "veg" },
          { id: "nv-tv2", name: "Veg Seekh Kebab", price: 179, diet: "veg" },
          { id: "nv-tv3", name: "Hara Bhara Kebab", price: 179, diet: "veg" }
        ]
      },
      {
        id: "nv-momo",
        name: "Momo",
        items: [
          { id: "nv-mo1", name: "CK Steam Momo", price: 90, diet: "nonveg" },
          { id: "nv-mo2", name: "Fried CK Momo", price: 100, diet: "nonveg" },
          { id: "nv-mo3", name: "Veg Momo", price: 80, diet: "veg" }
        ]
      },
      {
        id: "nv-breakfast",
        name: "Breakfast",
        items: [
          { id: "nv-bf1", name: "Egg to Order", price: 60, diet: "egg" },
          {
            id: "nv-bf2",
            name: "Omelette / Boiled",
            diet: "egg",
            variants: [
              { label: "Omelette", price: 60, diet: "egg" },
              { label: "Boiled", price: 50, diet: "egg" }
            ]
          },
          { id: "nv-bf3", name: "Bread Omelette", price: 79, diet: "egg" },
          { id: "nv-bf4", name: "Masala Omelette", price: 69, diet: "egg" },
          { id: "nv-bf5", name: "Naan Puri with Bhaji (3 pcs)", price: 79, diet: "veg" },
          { id: "nv-bf6", name: "Veg Sandwich", price: 79, diet: "veg" },
          { id: "nv-bf7", name: "Chicken Sandwich", price: 99, diet: "nonveg" }
        ]
      },
      {
        id: "nv-breads",
        name: "Breads / Roti / Naan",
        noPacking: true,
        items: [
          { id: "nv-br1", name: "Butter Naan", price: 45, diet: "veg" },
          { id: "nv-br2", name: "Garlic Naan", price: 70, diet: "veg" },
          { id: "nv-br3", name: "Plain Naan", price: 35, diet: "veg" },
          {
            id: "nv-br4",
            name: "Naan Puri",
            diet: "veg",
            variants: [
              { label: "Plain", price: 20, diet: "veg" },
              { label: "Butter", price: 30, diet: "veg" }
            ]
          },
          {
            id: "nv-br5",
            name: "Tandoori Roti",
            diet: "veg",
            variants: [
              { label: "Plain", price: 20, diet: "veg" },
              { label: "Butter", price: 30, diet: "veg" }
            ]
          }
        ]
      },
      {
        id: "nv-veg-main",
        name: "Veg Main Course",
        items: [
          { id: "nv-vm1", name: "Paneer Lababdar", price: 229, diet: "veg" },
          { id: "nv-vm2", name: "Paneer Butter Masala", price: 229, diet: "veg" },
          { id: "nv-vm3", name: "Kadai Paneer", price: 234, diet: "veg" },
          { id: "nv-vm4", name: "Matar Paneer", price: 234, diet: "veg" },
          { id: "nv-vm5", name: "Dal Makhani", price: 179, diet: "veg" },
          { id: "nv-vm6", name: "Dal Tadka", price: 159, diet: "veg" },
          { id: "nv-vm7", name: "Dal Fry", price: 139, diet: "veg" },
          { id: "nv-vm8", name: "Aloo Gobi Masala", price: 139, diet: "veg" },
          { id: "nv-vm9", name: "Mixed Veg Gravy", price: 179, diet: "veg" }
        ]
      },
      {
        id: "nv-nonveg-main",
        name: "Non-Veg Main Course",
        items: [
          { id: "nv-nvm1", name: "CK Tikka Masala (4 pcs)", price: 280, diet: "nonveg" },
          { id: "nv-nvm2", name: "CK Butter Masala", price: 270, diet: "nonveg" },
          { id: "nv-nvm3", name: "Kadai Chicken", price: 250, diet: "nonveg" },
          {
            id: "nv-nvm4",
            name: "Chicken Curry / Kasha",
            diet: "nonveg",
            variants: [
              { label: "Curry", price: 280, diet: "nonveg" },
              { label: "Kasha", price: 280, diet: "nonveg" }
            ]
          },
          { id: "nv-nvm5", name: "Chicken Keema", price: 280, diet: "nonveg" },
          { id: "nv-nvm6", name: "Egg Curry Masala", price: 140, diet: "egg" },
          { id: "nv-nvm7", name: "Fish Masala (Rohu)", price: 180, diet: "nonveg" }
        ]
      },
      {
        id: "nv-chinese-main",
        name: "Chinese Main Course",
        items: [
          {
            id: "nv-cm1",
            name: "Chilli Chicken (Main)",
            diet: "nonveg",
            variants: [
              { label: "Dry", price: 220, diet: "nonveg" },
              { label: "Gravy", price: 260, diet: "nonveg" }
            ]
          },
          { id: "nv-cm2", name: "Chicken Hot Garlic (Main)", price: 220, diet: "nonveg" },
          { id: "nv-cm3", name: "Prawn Choice Sauce", price: 329, diet: "nonveg" },
          { id: "nv-cm4", name: "Chilli Hot Garlic (Mushroom)", price: 200, diet: "veg" },
          { id: "nv-cm5", name: "Chicken Manchurian", price: 200, diet: "nonveg" },
          { id: "nv-cm6", name: "Chilli Fish", price: 280, diet: "nonveg" }
        ]
      },
      {
        id: "nv-rice-noodles",
        name: "Rice & Noodles",
        items: [
          { id: "nv-rn1", name: "Veg Fried Rice", price: 119, diet: "veg" },
          { id: "nv-rn2", name: "Chicken Fried Rice", price: 149, diet: "nonveg" },
          { id: "nv-rn3", name: "Egg Fried Rice", price: 129, diet: "egg" },
          { id: "nv-rn4", name: "Veg Noodles", price: 99, diet: "veg" },
          { id: "nv-rn5", name: "Chicken Noodles", price: 109, diet: "nonveg" },
          { id: "nv-rn6", name: "Egg Noodles", price: 109, diet: "egg" },
          { id: "nv-rn7", name: "Steam Rice", price: 99, diet: "veg" }
        ]
      },
      {
        id: "nv-salad",
        name: "Salad & Raita",
        items: [
          { id: "nv-sr1", name: "Green Salad", price: 50, diet: "veg" },
          { id: "nv-sr2", name: "Onion Salad", price: 50, diet: "veg" }
        ]
      },
      {
        id: "nv-dessert",
        name: "Dessert",
        items: [
          { id: "nv-ds1", name: "Gulab Jamun (2 pcs)", price: 40, diet: "veg" },
          { id: "nv-ds2", name: "Ice Cream (2 scoop)", price: 80, diet: "veg" }
        ]
      }
    ]
  }
};

const deliveryState = {
  activeOutlet: "cloud9",
  checkoutOutlet: "cloud9",
  activeCategory: "all",
  vegOnly: false,
  searchQuery: "",
  mode: "delivery", // "delivery" | "pickup" | "prebook"
  selectedVariants: {},
  carts: { cloud9: {}, navras: {} }
};

function fmtPrice(num) {
  const n = Math.round(Number(num || 0) * 100) / 100;
  return Number.isInteger(n) ? `₹${n.toLocaleString("en-IN")}` : `₹${n.toFixed(2)}`;
}

function getOutletContact(outletKey) {
  if (typeof OUTLET_CONTACTS !== "undefined" && OUTLET_CONTACTS[outletKey]) {
    return OUTLET_CONTACTS[outletKey];
  }
  return outletKey === "navras"
    ? { key: "navras", name: "Navras", phoneDisplay: "+91 75968 37576", whatsappE164: "917596837576", email: "navras@gnhost.qd.je" }
    : { key: "cloud9", name: "Cloud 9", phoneDisplay: "+91 75968 27576", whatsappE164: "917596827576", email: "cloud9@gnhost.qd.je" };
}

const MENU_IMAGE_BASE = "assets/menu/";
const AVAILABLE_MENU_PHOTOS = new Set([
  "tandoori-chicken.jpg",
  "paneer-tikka.jpg",
  "dahi-kebab.jpg",
  "chilli-chicken.jpg",
  "crispy-veg.jpg",
  "paneer-chilli.jpg",
  "papad.jpg",
  "fish-starter.jpg",
  "soup-veg.jpg",
  "soup-chicken.jpg",
  "fried-rice.jpg",
  "noodles.jpg",
  "steamed-rice.jpg",
  "dal.jpg",
  "paneer-curry.jpg",
  "veg-curry.jpg",
  "chicken-curry.jpg",
  "egg-curry.jpg",
  "fish-prawn-curry.jpg",
  "roti-naan.jpg",
  "salad.jpg",
  "momo.jpg",
  "breakfast-eggs.jpg",
  "sandwich-puri.jpg",
  "mocktail.jpg",
  "cocktail.jpg",
  "dessert.jpg",
  "biryani.jpg",
  "chaat-roll.jpg",
  "tea-coffee.jpg"
]);

const CATEGORY_IMAGE_MAP = {
  all: "biryani.jpg",
  "c9-tandoor": "tandoori-chicken.jpg",
  "c9-chinese-starters": "chilli-chicken.jpg",
  "c9-soup": "soup-veg.jpg",
  "c9-gravy-chinese": "paneer-chilli.jpg",
  "c9-main": "fried-rice.jpg",
  "c9-gravy-indian": "chicken-curry.jpg",
  "c9-breads": "roti-naan.jpg",
  "c9-naan": "roti-naan.jpg",
  "c9-salad": "salad.jpg",
  "c9-mocktail": "mocktail.jpg",
  "c9-cocktail": "cocktail.jpg",
  "nv-soup": "soup-chicken.jpg",
  "nv-veg-starters": "crispy-veg.jpg",
  "nv-nonveg-starters": "chilli-chicken.jpg",
  "nv-tandoori-nonveg": "tandoori-chicken.jpg",
  "nv-tandoori-veg": "paneer-tikka.jpg",
  "nv-momo": "momo.jpg",
  "nv-breakfast": "breakfast-eggs.jpg",
  "nv-breads": "roti-naan.jpg",
  "nv-veg-main": "paneer-curry.jpg",
  "nv-nonveg-main": "chicken-curry.jpg",
  "nv-chinese-main": "chilli-chicken.jpg",
  "nv-rice-noodles": "noodles.jpg",
  "nv-salad": "salad.jpg",
  "nv-dessert": "dessert.jpg"
};

const ITEM_IMAGE_OVERRIDES = {
  // Cloud IX Tandoor
  "c9-t1": "tandoori-chicken.jpg",
  "c9-t2": "tandoori-chicken.jpg",
  "c9-t3": "tandoori-chicken.jpg",
  "c9-t4": "dahi-kebab.jpg",
  "c9-t5": "dahi-kebab.jpg",
  "c9-t6": "tandoori-chicken.jpg",
  "c9-t7": "paneer-tikka.jpg",
  // Cloud IX Chinese Starters
  "c9-cs1": "chilli-chicken.jpg",
  "c9-cs2": "chilli-chicken.jpg",
  "c9-cs3": "chilli-chicken.jpg",
  "c9-cs4": "chilli-chicken.jpg",
  "c9-cs5": "chilli-chicken.jpg",
  "c9-cs6": "crispy-veg.jpg",
  "c9-cs7": "paneer-chilli.jpg",
  "c9-cs8": "paneer-chilli.jpg",
  "c9-cs9": "crispy-veg.jpg",
  "c9-cs10": "crispy-veg.jpg",
  "c9-cs11": "crispy-veg.jpg",
  "c9-cs12": "crispy-veg.jpg",
  "c9-cs13": "crispy-veg.jpg",
  "c9-cs14": "papad.jpg",
  "c9-cs15": "papad.jpg",
  // Cloud IX Soup
  "c9-sp1": "soup-veg.jpg",
  "c9-sp2": "soup-veg.jpg",
  "c9-sp3": "soup-veg.jpg",
  "c9-sp4": "soup-chicken.jpg",
  "c9-sp5": "soup-chicken.jpg",
  "c9-sp6": "soup-chicken.jpg",
  // Cloud IX Main Course
  "c9-mc1": "fried-rice.jpg",
  "c9-mc2": "noodles.jpg",
  "c9-mc3": "steamed-rice.jpg",
  "c9-mc4": "steamed-rice.jpg",
  "c9-mc5": "fried-rice.jpg",
  // Cloud IX Indian Gravy
  "c9-gi1": "dal.jpg",
  "c9-gi2": "paneer-curry.jpg",
  "c9-gi3": "paneer-curry.jpg",
  "c9-gi4": "paneer-curry.jpg",
  "c9-gi5": "paneer-curry.jpg",
  "c9-gi6": "paneer-curry.jpg",
  "c9-gi7": "veg-curry.jpg",
  "c9-gi8": "veg-curry.jpg",
  "c9-gi9": "veg-curry.jpg",
  "c9-gi10": "chicken-curry.jpg",
  "c9-gi11": "chicken-curry.jpg",
  "c9-gi12": "chicken-curry.jpg",
  "c9-gi13": "chicken-curry.jpg",
  // Navras Soup
  "nv-sp1": "soup-chicken.jpg",
  "nv-sp2": "soup-chicken.jpg",
  "nv-sp3": "soup-chicken.jpg",
  "nv-sp4": "soup-veg.jpg",
  "nv-sp5": "soup-veg.jpg",
  "nv-sp6": "soup-chicken.jpg",
  // Navras Veg Starters
  "nv-vs1": "paneer-chilli.jpg",
  "nv-vs2": "paneer-chilli.jpg",
  "nv-vs3": "paneer-chilli.jpg",
  "nv-vs4": "paneer-chilli.jpg",
  "nv-vs5": "crispy-veg.jpg",
  "nv-vs6": "paneer-chilli.jpg",
  "nv-vs7": "crispy-veg.jpg",
  "nv-vs8": "crispy-veg.jpg",
  "nv-vs9": "papad.jpg",
  "nv-vs10": "papad.jpg",
  "nv-vs11": "papad.jpg",
  "nv-vs12": "crispy-veg.jpg",
  "nv-vs13": "crispy-veg.jpg",
  "nv-vs14": "crispy-veg.jpg",
  // Navras Non-Veg Starters
  "nv-nvs1": "chilli-chicken.jpg",
  "nv-nvs2": "chilli-chicken.jpg",
  "nv-nvs3": "chilli-chicken.jpg",
  "nv-nvs4": "fish-starter.jpg",
  "nv-nvs5": "fish-starter.jpg",
  "nv-nvs6": "fish-starter.jpg",
  // Navras Breakfast
  "nv-bf1": "breakfast-eggs.jpg",
  "nv-bf2": "breakfast-eggs.jpg",
  "nv-bf3": "breakfast-eggs.jpg",
  "nv-bf4": "breakfast-eggs.jpg",
  "nv-bf5": "sandwich-puri.jpg",
  "nv-bf6": "sandwich-puri.jpg",
  "nv-bf7": "sandwich-puri.jpg",
  // Navras Veg Main
  "nv-vm1": "paneer-curry.jpg",
  "nv-vm2": "paneer-curry.jpg",
  "nv-vm3": "paneer-curry.jpg",
  "nv-vm4": "paneer-curry.jpg",
  "nv-vm5": "dal.jpg",
  "nv-vm6": "dal.jpg",
  "nv-vm7": "dal.jpg",
  "nv-vm8": "veg-curry.jpg",
  "nv-vm9": "veg-curry.jpg",
  // Navras Non-Veg Main
  "nv-nvm1": "chicken-curry.jpg",
  "nv-nvm2": "chicken-curry.jpg",
  "nv-nvm3": "chicken-curry.jpg",
  "nv-nvm4": "chicken-curry.jpg",
  "nv-nvm5": "chicken-curry.jpg",
  "nv-nvm6": "egg-curry.jpg",
  "nv-nvm7": "fish-prawn-curry.jpg",
  // Navras Chinese Main
  "nv-cm1": "chilli-chicken.jpg",
  "nv-cm2": "chilli-chicken.jpg",
  "nv-cm3": "fish-prawn-curry.jpg",
  "nv-cm4": "paneer-chilli.jpg",
  "nv-cm5": "chilli-chicken.jpg",
  "nv-cm6": "fish-prawn-curry.jpg",
  // Navras Rice & Noodles
  "nv-rn1": "fried-rice.jpg",
  "nv-rn2": "fried-rice.jpg",
  "nv-rn3": "fried-rice.jpg",
  "nv-rn4": "noodles.jpg",
  "nv-rn5": "noodles.jpg",
  "nv-rn6": "noodles.jpg",
  "nv-rn7": "steamed-rice.jpg"
};

function hasMenuPhoto(fileOrPath) {
  const slug = String(fileOrPath || "").replace(/^assets\/menu\//, "");
  return AVAILABLE_MENU_PHOTOS.has(slug);
}

function getCategoryImage(catId) {
  const file = CATEGORY_IMAGE_MAP[String(catId || "").toLowerCase()] || "tandoori-chicken.jpg";
  return hasMenuPhoto(file) ? `${MENU_IMAGE_BASE}${file}` : "";
}

function getDishImage(outletKey, item, categoryId) {
  const file = (item && ITEM_IMAGE_OVERRIDES[item.id]) || CATEGORY_IMAGE_MAP[String(categoryId || "").toLowerCase()] || "tandoori-chicken.jpg";
  return hasMenuPhoto(file) ? `${MENU_IMAGE_BASE}${file}` : "";
}

function getCartRowImage(outletKey, row) {
  if (row && row.img && hasMenuPhoto(row.img)) return row.img;
  const found = findMenuItem(outletKey, row && row.itemId);
  if (found) return getDishImage(outletKey, found.item, found.categoryId);
  return "";
}

function findMenuItem(outletKey, itemId) {
  const catObj = OUTLET_CATALOGS[outletKey];
  if (!catObj) return null;
  for (const cat of catObj.categories) {
    const found = cat.items.find(it => it.id === itemId);
    if (found) return { item: found, categoryId: cat.id, categoryName: cat.name, noPacking: Boolean(cat.noPacking) };
  }
  return null;
}

function getSelectedVariant(outletKey, item) {
  if (!item.variants || !item.variants.length) return null;
  const savedIdx = deliveryState.selectedVariants[`${outletKey}:${item.id}`];
  const fallbackIdx = deliveryState.vegOnly ? Math.max(0, item.variants.findIndex(v => v.diet === "veg")) : 0;
  const idx = savedIdx !== undefined ? Math.max(0, Math.min(savedIdx, item.variants.length - 1)) : fallbackIdx;
  return { idx, variant: item.variants[idx] };
}

function buildCartLineKey(itemId, variantLabel) {
  return variantLabel ? `${itemId}::${variantLabel}` : itemId;
}

function getCartItemsList(outletKey) {
  const map = deliveryState.carts[outletKey] || {};
  return Object.keys(map)
    .map(k => ({ key: k, ...map[k] }))
    .filter(row => row.qty > 0);
}

function isCartLineNoPacking(outletKey, row) {
  if (typeof row.noPacking === "boolean") return row.noPacking;
  const found = findMenuItem(outletKey, row.itemId);
  return Boolean(found && found.noPacking);
}

function calcOrderTotals(outletKey) {
  const items = getCartItemsList(outletKey);
  const itemCount = items.reduce((sum, x) => sum + x.qty, 0);
  const subtotal = Math.round(items.reduce((sum, x) => sum + x.qty * x.price, 0) * 100) / 100;
  const deliveryCharge =
    deliveryState.mode === "delivery" && items.length > 0 && subtotal < FREE_DELIVERY_THRESHOLD
      ? DELIVERY_FEE_UNDER_THRESHOLD
      : 0;
  const packRate = PACKAGING_RATE_BY_OUTLET[outletKey] || 0;
  const packingQty =
    deliveryState.mode === "prebook" || deliveryCharge > 0
      ? 0
      : items.reduce((sum, x) => sum + (isCartLineNoPacking(outletKey, x) ? 0 : x.qty), 0);
  const packagingCharge = Math.round(packingQty * packRate * 100) / 100;
  const freeDeliveryRemaining =
    deliveryState.mode === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD
      ? Math.round((FREE_DELIVERY_THRESHOLD - subtotal) * 100) / 100
      : 0;
  const gst = Math.round((subtotal + packagingCharge) * 0.05 * 100) / 100;
  const total = Math.round((subtotal + packagingCharge + deliveryCharge + gst) * 100) / 100;
  const hasBarOnly = items.some(x => x.barOnly);
  return {
    items,
    itemCount,
    subtotal,
    packRate,
    packingQty,
    packagingCharge,
    deliveryCharge,
    freeDeliveryRemaining,
    gst,
    total,
    hasBarOnly
  };
}

function getCategoryIconSvg(catId) {
  const id = String(catId || "").toLowerCase();
  if (id === "all") {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
  }
  if (id.includes("tandoor")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c.5 4.2-3 5.5-3 9.2a4.5 4.5 0 0 0 9 0c0-2.4-1.3-4.3-2.4-5.7-.3 1.7-1.1 2.7-2.2 3-.1-2.5-.5-4.7-1.4-6.5z"/><path d="M8.5 19.5a5 5 0 0 0 7 0"/></svg>';
  }
  if (id.includes("soup")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16a8 8 0 0 1-16 0z"/><path d="M9 5c0 1.5 1 2 1 3.5M14 4c0 1.5 1 2 1 3.5M6 20h12"/></svg>';
  }
  if (id.includes("bread") || id.includes("naan")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="6"/><path d="M8 10.5h.01M12 13.5h.01M15.5 11h.01"/></svg>';
  }
  if (id.includes("salad")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>';
  }
  if (id.includes("mocktail") || id.includes("cocktail")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h14l-7 9-7-9z"/><path d="M12 12v8M8 20h8"/></svg>';
  }
  if (id.includes("momo")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16c0-5 4-9 9-9s9 4 9 9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 8c.6 1.5 1.8 2.5 3 2.5S14.4 9.5 15 8"/></svg>';
  }
  if (id.includes("breakfast")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v3M10 2v3M14 2v3"/></svg>';
  }
  if (id.includes("dessert")) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M12 7v4"/><path d="M12 4a1.5 1.5 0 0 1 0 3"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11h18M5 11a7 7 0 0 0 14 0"/><path d="M12 4v3M8 20h8"/></svg>';
}

function renderDeliveryProgressHtml(outletKey) {
  const t = calcOrderTotals(outletKey);
  const packRate = PACKAGING_RATE_BY_OUTLET[outletKey] || 0;
  if (deliveryState.mode !== "delivery") {
    const modeNote =
      deliveryState.mode === "pickup"
        ? `Self-Pickup · ₹0 delivery fee · Packing ₹${packRate}/item (No extra charge for Roti & Naan)`
        : "Dine-In Prebook · ₹0 delivery & ₹0 packing charges · Cocktails unlocked";
    return `<div class="delivery-meter unlocked"><strong>${modeNote}</strong><span>QR / UPI Payment Only</span></div>`;
  }
  const pct = Math.min(100, Math.round((t.subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  if (t.subtotal >= FREE_DELIVERY_THRESHOLD) {
    return `
      <div class="delivery-meter unlocked">
        <div class="delivery-meter-top">
          <strong>FREE Home Delivery Unlocked!</strong>
          <span>${fmtPrice(t.subtotal)} / ${fmtPrice(FREE_DELIVERY_THRESHOLD)}</span>
        </div>
        <div class="meter-track"><div class="meter-fill" style="width:100%;"></div></div>
        <span class="meter-sub">Packing ₹${packRate}/item (No extra charge for Roti &amp; Naan) · QR Payment Only</span>
      </div>`;
  }
  return `
    <div class="delivery-meter">
      <div class="delivery-meter-top">
        <strong>${t.itemCount ? `Add ${fmtPrice(t.freeDeliveryRemaining)} more for FREE Delivery` : `FREE Home Delivery on orders ${fmtPrice(FREE_DELIVERY_THRESHOLD)}+`}</strong>
        <span>₹${FREE_DELIVERY_THRESHOLD} min for free</span>
      </div>
      <div class="meter-track"><div class="meter-fill" style="width:${pct}%;"></div></div>
      <span class="meter-sub">Under ₹350: ₹50 delivery (No packing charge) · QR Payment Only</span>
    </div>`;
}

function saveCartState() {
  try {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        carts: deliveryState.carts,
        mode: deliveryState.mode,
        activeOutlet: deliveryState.activeOutlet
      })
    );
  } catch (_) {}
}

function loadCartState() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      if (raw.carts && typeof raw.carts === "object") {
        deliveryState.carts.cloud9 = raw.carts.cloud9 && typeof raw.carts.cloud9 === "object" ? raw.carts.cloud9 : {};
        deliveryState.carts.navras = raw.carts.navras && typeof raw.carts.navras === "object" ? raw.carts.navras : {};
      }
      if (raw.mode === "delivery" || raw.mode === "pickup" || raw.mode === "prebook") {
        deliveryState.mode = raw.mode;
      }
      if (raw.activeOutlet === "cloud9" || raw.activeOutlet === "navras") {
        deliveryState.activeOutlet = raw.activeOutlet;
      }
    }
  } catch (_) {}
}

function selectMenuOutlet(outletKey, scrollToSection) {
  if (!OUTLET_CATALOGS[outletKey]) return;
  deliveryState.activeOutlet = outletKey;
  deliveryState.activeCategory = "all";
  saveCartState();
  renderMenuSection();
  if (typeof updateCartFloatingBar === "function") updateCartFloatingBar();
  if (typeof flashSkeleton === "function" && typeof document !== "undefined") {
    const label = `Loading ${getOutletContact(outletKey).name} menu…`;
    flashSkeleton(document.getElementById("menuOutletBanner"), "menuLoadingStatus", label, 190);
    flashSkeleton(document.getElementById("menuCatPills"), null, "", 190);
    flashSkeleton(document.getElementById("menuItemsWrap"), null, "", 210);
  }
  if (scrollToSection) {
    const sec = document.getElementById("menu");
    if (sec && typeof sec.scrollIntoView === "function") {
      sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
}

function setOrderMode(mode) {
  if (mode !== "delivery" && mode !== "pickup" && mode !== "prebook") return;
  deliveryState.mode = mode;
  saveCartState();
  renderMenuSection();
  if (typeof updateCartFloatingBar === "function") updateCartFloatingBar();
  renderCartModal();
}

function setMenuCategory(catId) {
  deliveryState.activeCategory = catId || "all";
  renderMenuItems();
  if (typeof flashSkeleton === "function" && typeof document !== "undefined") {
    flashSkeleton(document.getElementById("menuItemsWrap"), "menuLoadingStatus", "Updating menu dishes…", 150);
  }
  document.querySelectorAll("#menuCatPills .cat-chip").forEach(btn => {
    const match = btn.dataset.cat === deliveryState.activeCategory;
    btn.classList.toggle("active", match);
    btn.setAttribute("aria-pressed", String(match));
    if (match && typeof btn.scrollIntoView === "function") {
      try { btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch (_) {}
    }
  });
  const showAllBtn = document.getElementById("btnResetCat");
  if (showAllBtn) showAllBtn.classList.toggle("hidden", deliveryState.activeCategory === "all");
}

function toggleVegOnlyFilter(val) {
  deliveryState.vegOnly = val !== undefined ? Boolean(val) : !deliveryState.vegOnly;
  const btn = document.getElementById("btnVegFilter");
  if (btn) {
    btn.classList.toggle("active", deliveryState.vegOnly);
    btn.setAttribute("aria-pressed", String(deliveryState.vegOnly));
  }
  renderMenuItems();
}

function setMenuSearch(q) {
  deliveryState.searchQuery = String(q || "").trim().toLowerCase();
  renderMenuItems();
}

function selectMenuVariant(outletKey, itemId, vIdx) {
  deliveryState.selectedVariants[`${outletKey}:${itemId}`] = Number(vIdx);
  renderMenuItems();
}

function addItemToCart(outletKey, itemId) {
  const found = findMenuItem(outletKey, itemId);
  if (!found) return;
  const { item, categoryId, categoryName, noPacking } = found;
  if (item.barOnly && deliveryState.mode !== "prebook") {
    showToast("Bar cocktails are available for Dine-In Prebook only.");
    return;
  }
  const sel = getSelectedVariant(outletKey, item);
  const variantLabel = sel ? sel.variant.label : "";
  const unitPrice = sel ? sel.variant.price : item.price;
  const diet = sel ? sel.variant.diet : item.diet;
  const lineKey = buildCartLineKey(itemId, variantLabel);
  const cart = deliveryState.carts[outletKey];
  if (cart[lineKey]) {
    cart[lineKey].qty += 1;
  } else {
    cart[lineKey] = {
      itemId,
      name: item.name,
      variant: variantLabel,
      price: unitPrice,
      diet,
      category: categoryName,
      img: getDishImage(outletKey, item, categoryId),
      barOnly: Boolean(item.barOnly),
      noPacking: Boolean(noPacking),
      qty: 1
    };
  }
  deliveryState.checkoutOutlet = outletKey;
  saveCartState();
  renderMenuItems();
  updateCartFloatingBar();
  showToast(`Added ${item.name}${variantLabel ? ` (${variantLabel})` : ""} · ${getOutletContact(outletKey).name}`);
}

function adjustCartItemQty(outletKey, lineKey, delta) {
  const cart = deliveryState.carts[outletKey];
  if (!cart || !cart[lineKey]) return;
  const nextQty = cart[lineKey].qty + delta;
  if (nextQty <= 0) delete cart[lineKey];
  else cart[lineKey].qty = nextQty;
  saveCartState();
  renderMenuItems();
  updateCartFloatingBar();
  renderCartModal();
}

function removeBarOnlyItems(outletKey) {
  const cart = deliveryState.carts[outletKey];
  if (!cart) return;
  Object.keys(cart).forEach(k => {
    if (cart[k] && cart[k].barOnly) delete cart[k];
  });
  saveCartState();
  renderMenuItems();
  updateCartFloatingBar();
  renderCartModal();
  showToast("Removed dine-in bar cocktails from cart");
}

function clearOutletCart(outletKey) {
  deliveryState.carts[outletKey] = {};
  saveCartState();
  renderMenuItems();
  updateCartFloatingBar();
  renderCartModal();
}

function renderDietBadge(diet) {
  if (diet === "veg") {
    return '<span class="diet-dot diet-veg" title="Vegetarian" aria-label="Vegetarian"><i></i></span>';
  }
  if (diet === "egg") {
    return '<span class="diet-dot diet-egg" title="Contains Egg" aria-label="Contains Egg"><i></i></span>';
  }
  if (diet === "nonveg") {
    return '<span class="diet-dot diet-nonveg" title="Non-Vegetarian" aria-label="Non-Vegetarian"><i></i></span>';
  }
  return '<span class="diet-dot diet-mixed" title="Veg / Non-Veg Options" aria-label="Multiple Options"><i></i></span>';
}

function renderMenuSection() {
  const outletKey = deliveryState.activeOutlet;
  const catObj = OUTLET_CATALOGS[outletKey];
  const contact = getOutletContact(outletKey);

  // Sync outlet tabs & mode pills
  document.querySelectorAll("[data-menu-outlet]").forEach(btn => {
    const active = btn.dataset.menuOutlet === outletKey;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  document.querySelectorAll("[data-order-mode]").forEach(btn => {
    const active = btn.dataset.orderMode === deliveryState.mode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  // Update active outlet info banner + live free-delivery progress meter
  const banner = document.getElementById("menuOutletBanner");
  if (banner && catObj) {
    if (typeof clearContainerSkeleton === "function") clearContainerSkeleton(banner, "menuLoadingStatus");
    const packRate = PACKAGING_RATE_BY_OUTLET[outletKey] || 0;
    const closedMon = outletKey === "cloud9" && typeof isCloud9ClosedToday === "function" && isCloud9ClosedToday();
    const closedBanner = closedMon
      ? `<div class="form-status show warn" style="margin:10px 0 0; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;"><span><strong>Cloud 9 is Closed on Mondays (Weekly Off).</strong> Orders &amp; dine-in resume Tuesday — browse the menu or order from Navras today.</span><button type="button" class="btn btn-primary btn-sm" onclick="selectMenuOutlet('navras', true)">Order from Navras</button></div>`
      : "";
    banner.innerHTML = `
      <div class="menu-outlet-meta">
        <div>
          <strong>${escapeHtml(catObj.brandTitle)}</strong>
          <span>${escapeHtml(catObj.tagline)} · <em>${escapeHtml(catObj.note)}</em> · <strong>Packing ₹${packRate}/item on pickup &amp; ₹350+ orders (waived when ₹50 delivery applies · No extra charge for Roti &amp; Naan)</strong>${outletKey === "cloud9" ? " · <strong>Closed on Mondays</strong>" : ""}</span>
        </div>
        <div class="menu-contact-links">
          <a href="tel:${escapeHtml("+" + contact.whatsappE164)}" class="btn btn-outline btn-sm">${escapeHtml(contact.phoneDisplay)}</a>
          <a href="mailto:${escapeHtml(contact.email)}" class="btn btn-outline btn-sm">${escapeHtml(contact.email)}</a>
        </div>
      </div>
      ${closedBanner}
      ${renderDeliveryProgressHtml(outletKey)}
    `;
  }

  // Category icon-card rail
  const pillsWrap = document.getElementById("menuCatPills");
  if (pillsWrap && catObj) {
    if (typeof clearContainerSkeleton === "function") clearContainerSkeleton(pillsWrap);
    const totalDishes = catObj.categories.reduce((s, c) => s + c.items.length, 0);
    const allImg = getCategoryImage("all");
    const pills = [
      `<button type="button" class="cat-chip ${deliveryState.activeCategory === "all" ? "active" : ""}" data-cat="all" aria-pressed="${deliveryState.activeCategory === "all"}">
         ${allImg ? `<img class="cat-thumb" src="${escapeHtml(allImg)}" alt="" width="28" height="28" loading="lazy" decoding="async" />` : `<span class="cat-ico">${getCategoryIconSvg("all")}</span>`}
         <span class="cat-name">All Dishes</span>
         <span class="cat-cnt">${totalDishes}</span>
       </button>`
    ];
    catObj.categories.forEach(cat => {
      const act = deliveryState.activeCategory === cat.id;
      const catImg = getCategoryImage(cat.id);
      pills.push(
        `<button type="button" class="cat-chip ${act ? "active" : ""}" data-cat="${escapeHtml(cat.id)}" aria-pressed="${act}">
           ${catImg ? `<img class="cat-thumb" src="${escapeHtml(catImg)}" alt="" width="28" height="28" loading="lazy" decoding="async" />` : `<span class="cat-ico">${getCategoryIconSvg(cat.id)}</span>`}
           <span class="cat-name">${escapeHtml(cat.name)}</span>
           <span class="cat-cnt">${cat.items.length}</span>
         </button>`
      );
    });
    pillsWrap.innerHTML = pills.join("");
  }
  const showAllBtn = document.getElementById("btnResetCat");
  if (showAllBtn) showAllBtn.classList.toggle("hidden", deliveryState.activeCategory === "all");

  renderMenuItems();
  if (typeof wireSkeletonImages === "function" && typeof document !== "undefined") {
    wireSkeletonImages(document.getElementById("menuCatPills"));
  }
  updateCartFloatingBar();
}

function renderMenuItems() {
  const wrap = document.getElementById("menuItemsWrap");
  if (!wrap) return;
  if (typeof clearContainerSkeleton === "function") clearContainerSkeleton(wrap);
  const outletKey = deliveryState.activeOutlet;
  const catObj = OUTLET_CATALOGS[outletKey];
  if (!catObj) return;

  const q = deliveryState.searchQuery;
  const vegOnly = deliveryState.vegOnly;
  const activeCat = deliveryState.activeCategory;
  const blocks = [];

  catObj.categories.forEach(cat => {
    if (activeCat !== "all" && cat.id !== activeCat) return;
    const matched = cat.items.filter(item => {
      if (vegOnly) {
        const hasVeg = item.diet === "veg" || (item.variants && item.variants.some(v => v.diet === "veg"));
        if (!hasVeg) return false;
      }
      if (q) {
        const hay = `${item.name} ${cat.name} ${item.tag || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (!matched.length) return;

    const cards = matched.map(item => {
      const sel = getSelectedVariant(outletKey, item);
      const dispPrice = sel ? sel.variant.price : item.price;
      const dispDiet = sel ? sel.variant.diet : item.diet;
      const variantLabel = sel ? sel.variant.label : "";
      const lineKey = buildCartLineKey(item.id, variantLabel);
      const cartEntry = deliveryState.carts[outletKey][lineKey];
      const qty = cartEntry ? cartEntry.qty : 0;
      const barBlocked = item.barOnly && deliveryState.mode !== "prebook";

      const variantsHtml = item.variants
        ? `<div class="variant-row">${item.variants
            .map((v, idx) => {
              if (vegOnly && v.diet !== "veg") return "";
              const vAct = sel && sel.idx === idx;
              return `<button type="button" class="var-chip ${vAct ? "active" : ""}" data-action="pick-variant" data-outlet="${escapeHtml(outletKey)}" data-item="${escapeHtml(item.id)}" data-vidx="${idx}">${escapeHtml(v.label)} ${fmtPrice(v.price)}</button>`;
            })
            .join("")}</div>`
        : "";

      const actionHtml = barBlocked
        ? `<button type="button" class="btn btn-outline btn-sm" data-action="switch-prebook" title="Switch to Dine-In Prebook to select cocktails">Dine-In Only</button>`
        : qty > 0
        ? `<div class="qty-stepper" aria-label="Quantity selector">
             <button type="button" data-action="dec-item" data-outlet="${escapeHtml(outletKey)}" data-line="${escapeHtml(lineKey)}" aria-label="Decrease quantity">−</button>
             <span>${qty}</span>
             <button type="button" data-action="inc-item" data-outlet="${escapeHtml(outletKey)}" data-line="${escapeHtml(lineKey)}" aria-label="Increase quantity">+</button>
           </div>`
        : `<button type="button" class="btn btn-primary btn-sm" data-action="add-item" data-outlet="${escapeHtml(outletKey)}" data-item="${escapeHtml(item.id)}">+ Add</button>`;

      const packRate = PACKAGING_RATE_BY_OUTLET[outletKey] || 0;
      const packBadge = cat.noPacking
        ? `<span class="nopack-tag">No extra packing charge</span>`
        : !item.barOnly && deliveryState.mode !== "prebook"
        ? `<span class="pack-fee-txt">+₹${packRate} pack</span>`
        : "";

      const dishImg = getDishImage(outletKey, item, cat.id);
      const previewCaption = `${item.name}${variantLabel ? ` (${variantLabel})` : ""} — ${fmtPrice(dispPrice)} · ${cat.name}`;
      const thumbHtml = dishImg
        ? `<button type="button" class="menu-thumb-btn" data-action="preview-dish" data-img="${escapeHtml(dishImg)}" data-caption="${escapeHtml(previewCaption)}" aria-label="View photo of ${escapeHtml(item.name)}">
             <img class="menu-item-thumb" src="${escapeHtml(dishImg)}" alt="${escapeHtml(item.name)}" width="84" height="84" loading="lazy" decoding="async" />
           </button>`
        : `<div class="menu-thumb-tile" aria-hidden="true">${getCategoryIconSvg(cat.id)}</div>`;
      return `
        <article class="menu-item-card">
          <div class="menu-item-main">
            ${thumbHtml}
            <div class="menu-item-info">
              <div class="menu-item-top">
                <div class="menu-item-title-wrap">
                  ${renderDietBadge(dispDiet)}
                  <div>
                    <h4>${escapeHtml(item.name)}</h4>
                    ${item.tag ? `<span class="chef-tag">${escapeHtml(item.tag)}</span>` : ""}
                    ${item.barOnly ? `<span class="bar-tag">Silver Lining Bar</span>` : ""}
                    ${packBadge}
                  </div>
                </div>
                <div class="menu-item-price">${fmtPrice(dispPrice)}</div>
              </div>
            </div>
          </div>
          ${variantsHtml}
          <div class="menu-item-foot">
            <span class="menu-item-sub">${escapeHtml(cat.name)} · +5% GST</span>
            ${actionHtml}
          </div>
        </article>
      `;
    });

    const catHeadImg = getCategoryImage(cat.id);
    blocks.push(`
      <div class="menu-cat-group">
        <div class="menu-cat-head">
          <div class="menu-cat-title-row">
            ${catHeadImg ? `<img class="cat-head-thumb" src="${escapeHtml(catHeadImg)}" alt="${escapeHtml(cat.name)}" width="44" height="44" loading="lazy" decoding="async" />` : `<span class="cat-head-ico">${getCategoryIconSvg(cat.id)}</span>`}
            <div>
              <h3>${escapeHtml(cat.name)}</h3>
              ${cat.noPacking ? `<small class="cat-head-note">No extra packing charge for this category</small>` : ""}
            </div>
          </div>
          <div class="menu-cat-meta">
            <span class="cat-head-count">${matched.length} item${matched.length === 1 ? "" : "s"}</span>
            ${activeCat !== "all" ? `<button type="button" class="btn btn-outline btn-sm" onclick="setMenuCategory('all')">All Sections</button>` : ""}
          </div>
        </div>
        <div class="menu-items-grid">${cards.join("")}</div>
      </div>
    `);
  });

  wrap.innerHTML = blocks.length
    ? blocks.join("")
    : `<div class="menu-empty">No matching dishes found for your current filter. <button type="button" class="btn btn-outline btn-sm" onclick="toggleVegOnlyFilter(false); setMenuCategory('all'); const s=document.getElementById('menuSearchInput'); if(s) s.value=''; setMenuSearch('');">Reset Filters</button></div>`;
  if (typeof wireSkeletonImages === "function") wireSkeletonImages(wrap);
  if (typeof syncScrapbookFromDelivery === "function") syncScrapbookFromDelivery();
}

function updateCartFloatingBar() {
  const c9 = calcOrderTotals("cloud9");
  const nv = calcOrderTotals("navras");
  const totalCount = c9.itemCount + nv.itemCount;
  const headerBadge = document.getElementById("headerCartCount");
  if (headerBadge) headerBadge.textContent = String(totalCount);

  const bar = document.getElementById("cartFloatingBar");
  if (!bar) return;
  if (totalCount === 0) {
    bar.classList.add("hidden");
    return;
  }

  let focusKey = deliveryState.checkoutOutlet;
  if (calcOrderTotals(focusKey).itemCount === 0) {
    focusKey = c9.itemCount > 0 ? "cloud9" : "navras";
    deliveryState.checkoutOutlet = focusKey;
  }
  const t = calcOrderTotals(focusKey);
  const summaryEl = document.getElementById("floatingCartSummary");
  if (summaryEl) {
    const dualNote = c9.itemCount > 0 && nv.itemCount > 0 ? ` (+ Navras ${nv.itemCount} / Cloud 9 ${c9.itemCount})` : "";
    summaryEl.textContent = `${getOutletContact(focusKey).name}: ${t.itemCount} item${t.itemCount === 1 ? "" : "s"} · ${fmtPrice(t.total)} incl. GST${dualNote}`;
  }
  bar.classList.remove("hidden");
}

function openCartModal(preferredOutlet) {
  const c9 = calcOrderTotals("cloud9");
  const nv = calcOrderTotals("navras");
  if (preferredOutlet && OUTLET_CATALOGS[preferredOutlet]) {
    deliveryState.checkoutOutlet = preferredOutlet;
  } else if (calcOrderTotals(deliveryState.activeOutlet).itemCount > 0) {
    deliveryState.checkoutOutlet = deliveryState.activeOutlet;
  } else if (c9.itemCount > 0) {
    deliveryState.checkoutOutlet = "cloud9";
  } else if (nv.itemCount > 0) {
    deliveryState.checkoutOutlet = "navras";
  } else {
    deliveryState.checkoutOutlet = deliveryState.activeOutlet;
  }
  renderCartModal();
  const modal = document.getElementById("cartModal");
  if (modal) modal.classList.add("open");
}

function closeCartModal() {
  const modal = document.getElementById("cartModal");
  if (modal) modal.classList.remove("open");
}

function setCheckoutOutlet(outletKey) {
  if (!OUTLET_CATALOGS[outletKey]) return;
  deliveryState.checkoutOutlet = outletKey;
  renderCartModal();
}

function renderCartModal() {
  const modal = document.getElementById("cartModal");
  if (!modal) return;
  const outletKey = deliveryState.checkoutOutlet;
  const contact = getOutletContact(outletKey);
  const c9 = calcOrderTotals("cloud9");
  const nv = calcOrderTotals("navras");
  const totals = calcOrderTotals(outletKey);

  // Switcher tabs inside cart drawer
  const tabsWrap = document.getElementById("cartOutletTabs");
  if (tabsWrap) {
    tabsWrap.innerHTML = `
      <button type="button" class="pill-btn ${outletKey === "cloud9" ? "active" : ""}" onclick="setCheckoutOutlet('cloud9')">Cloud 9 (${c9.itemCount})</button>
      <button type="button" class="pill-btn ${outletKey === "navras" ? "active" : ""}" onclick="setCheckoutOutlet('navras')">Navras (${nv.itemCount})</button>
    `;
  }

  // Update dispatch outlet label & mode toggle fields
  const outletMetaEl = document.getElementById("cartOutletContactNote");
  if (outletMetaEl) {
    outletMetaEl.innerHTML = `Direct Dispatch: <strong>${escapeHtml(contact.name)} Kitchen</strong> · <a href="tel:${escapeHtml("+" + contact.whatsappE164)}">${escapeHtml(contact.phoneDisplay)}</a> · <a href="mailto:${escapeHtml(contact.email)}">${escapeHtml(contact.email)}</a>`;
  }

  const modeSelect = document.getElementById("delMode");
  if (modeSelect && modeSelect.value !== deliveryState.mode) {
    modeSelect.value = deliveryState.mode;
  }

  const addrWrap = document.getElementById("delAddressFields");
  const addrInput = document.getElementById("delAddress");
  if (addrWrap) addrWrap.classList.toggle("hidden", deliveryState.mode !== "delivery");
  if (addrInput) addrInput.required = deliveryState.mode === "delivery";

  const listWrap = document.getElementById("cartItemsList");
  const billWrap = document.getElementById("cartBillSummary");
  const formWrap = document.getElementById("cartCheckoutForm");
  const barWarnEl = document.getElementById("cartBarWarning");

  if (!totals.items.length) {
    if (listWrap) {
      listWrap.innerHTML = `<div class="menu-empty" style="padding:20px;">Your ${escapeHtml(contact.name)} order basket is empty. Add dishes from the menu above to order delivery or pickup.</div>`;
    }
    if (billWrap) billWrap.innerHTML = "";
    if (formWrap) formWrap.classList.add("hidden");
    if (barWarnEl) barWarnEl.classList.add("hidden");
    return;
  }

  if (formWrap) formWrap.classList.remove("hidden");

  if (barWarnEl) {
    const closedMon = outletKey === "cloud9" && typeof isCloud9ClosedToday === "function" && isCloud9ClosedToday();
    const barBlocked = deliveryState.mode !== "prebook" && totals.hasBarOnly;
    barWarnEl.classList.toggle("hidden", !barBlocked && !closedMon);
    if (closedMon) {
      barWarnEl.innerHTML = `<strong>Cloud 9 is Closed on Mondays (Weekly Off).</strong> Checkout resumes Tuesday. <button type="button" class="btn btn-primary btn-sm" onclick="setCheckoutOutlet('navras')">Switch to Navras</button>`;
    } else if (barBlocked) {
      barWarnEl.innerHTML = `Cocktails on your ${escapeHtml(contact.name)} ticket are <strong>Dine-In Prebook Only</strong> and cannot be dispatched via delivery/pickup. <button type="button" class="btn btn-outline btn-sm" onclick="removeBarOnlyItems('${escapeHtml(outletKey)}')">Remove Cocktails</button> <button type="button" class="btn btn-outline btn-sm" onclick="setOrderMode('prebook')">Switch to Dine-In Prebook</button>`;
    }
  }

  if (listWrap) {
    listWrap.innerHTML = totals.items
      .map(row => {
        const label = row.variant ? `${row.name} (${row.variant})` : row.name;
        const noPack = isCartLineNoPacking(outletKey, row);
        const packNote =
          deliveryState.mode === "prebook"
            ? ""
            : totals.deliveryCharge > 0
            ? " · No packing charge"
            : noPack
            ? " · No extra packing charge"
            : ` · +₹${totals.packRate} packing`;
        const cartImg = getCartRowImage(outletKey, row);
        const foundCat = findMenuItem(outletKey, row.itemId);
        const cartThumbHtml = cartImg
          ? `<img class="cart-item-thumb" src="${escapeHtml(cartImg)}" alt="${escapeHtml(row.name)}" width="48" height="48" loading="lazy" decoding="async" />`
          : `<div class="cart-item-tile" aria-hidden="true">${getCategoryIconSvg(foundCat ? foundCat.categoryId : "all")}</div>`;
        return `
          <div class="cart-line">
            <div class="cart-line-info">
              ${cartThumbHtml}
              <div class="cart-line-text">
                <div class="cart-line-title">${renderDietBadge(row.diet)}<strong>${escapeHtml(label)}</strong></div>
                <span>${fmtPrice(row.price)} each${row.barOnly ? " · Bar Only" : ""}${packNote}</span>
              </div>
            </div>
            <div class="cart-line-actions">
              <div class="qty-stepper">
                <button type="button" data-action="dec-item" data-outlet="${escapeHtml(outletKey)}" data-line="${escapeHtml(row.key)}" aria-label="Decrease quantity">−</button>
                <span>${row.qty}</span>
                <button type="button" data-action="inc-item" data-outlet="${escapeHtml(outletKey)}" data-line="${escapeHtml(row.key)}" aria-label="Increase quantity">+</button>
              </div>
              <div class="cart-line-total">${fmtPrice(row.qty * row.price)}</div>
            </div>
          </div>
        `;
      })
      .join("");
    if (typeof wireSkeletonImages === "function") wireSkeletonImages(listWrap);
  }

  if (billWrap) {
    const modeLabel =
      deliveryState.mode === "delivery"
        ? "Home Delivery"
        : deliveryState.mode === "pickup"
        ? "Self-Pickup Counter"
        : "Dine-In Prebook";
    const rows = [
      `<div class="bill-row"><span>Fulfillment Mode</span><strong>${modeLabel}</strong></div>`,
      `<div class="bill-row"><span>Payment Method</span><strong>${PAYMENT_METHOD_LABEL}</strong></div>`,
      `<div class="bill-row"><span>Items Subtotal (${totals.itemCount})</span><span>${fmtPrice(totals.subtotal)}</span></div>`
    ];
    if (totals.packagingCharge > 0) {
      rows.push(`<div class="bill-row"><span>Packaging Charges</span><span>${fmtPrice(totals.packagingCharge)}</span></div>`);
    }
    if (deliveryState.mode === "delivery") {
      rows.push(
        `<div class="bill-row"><span>Delivery Charge</span><span>${totals.deliveryCharge === 0 ? "FREE" : fmtPrice(totals.deliveryCharge)}</span></div>`
      );
    }
    rows.push(`<div class="bill-row"><span>GST (5%)</span><span>${fmtPrice(totals.gst)}</span></div>`);
    rows.push(`<div class="bill-row total"><span>Total Payable</span><strong>${fmtPrice(totals.total)}</strong></div>`);
    billWrap.innerHTML = `${renderDeliveryProgressHtml(outletKey)}${rows.join("")}`;
  }
}

function collectDeliveryPayload() {
  const name = (document.getElementById("delName")?.value || "").trim();
  const phone = (document.getElementById("delPhone")?.value || "").trim();
  const address = (document.getElementById("delAddress")?.value || "").trim();
  const landmark = (document.getElementById("delLandmark")?.value || "").trim();
  const payment = PAYMENT_METHOD_LABEL;
  const notes = (document.getElementById("delNotes")?.value || "").trim();
  return { name, phone, address, landmark, payment, notes };
}

function validateDeliveryOrder(outletKey, p) {
  const totals = calcOrderTotals(outletKey);
  if (!totals.items.length) return "Add at least one item to your order first.";
  if (outletKey === "cloud9" && typeof isCloud9ClosedToday === "function" && isCloud9ClosedToday()) {
    return "Cloud 9 is closed on Mondays (weekly off). Orders resume Tuesday — or switch to Navras today.";
  }
  if (deliveryState.mode !== "prebook" && totals.hasBarOnly) {
    return "Remove Dine-In Bar cocktails or switch Fulfillment Mode to Dine-In Prebook.";
  }
  if (!p.name || p.name.length < 2) return "Please enter your full name.";
  if (!/^\+?[0-9\s-]{8,16}$/.test(p.phone)) return "Please enter a valid 10-digit phone number.";
  if (deliveryState.mode === "delivery" && (!p.address || p.address.length < 8)) {
    return "Please enter a complete street/flat delivery address.";
  }
  return "";
}

function buildOrderTicketText(orderRef, outletKey, p, totals) {
  const contact = getOutletContact(outletKey);
  const modeLabel =
    deliveryState.mode === "delivery"
      ? "HOME DELIVERY"
      : deliveryState.mode === "pickup"
      ? "SELF-PICKUP"
      : "DINE-IN PREBOOK";

  const lines = [
    `*G.N HOSPITALITY — ${contact.name.toUpperCase()} (${modeLabel})*`,
    `Order Ref: ${orderRef}`,
    `Customer: ${p.name} (${p.phone})`,
    `Payment: ${p.payment}`
  ];
  if (deliveryState.mode === "delivery") {
    lines.push(`Delivery Address: ${p.address}${p.landmark ? ` (Landmark: ${p.landmark})` : ""}`);
  }
  lines.push("--- ORDER ITEMS ---");
  totals.items.forEach((row, idx) => {
    const label = row.variant ? `${row.name} (${row.variant})` : row.name;
    lines.push(`${idx + 1}. ${label} × ${row.qty} = ${fmtPrice(row.qty * row.price)}`);
  });
  lines.push("-------------------");
  lines.push(`Subtotal: ${fmtPrice(totals.subtotal)}`);
  if (totals.packagingCharge > 0) {
    lines.push(`Packaging Charges: ${fmtPrice(totals.packagingCharge)}`);
  }
  if (deliveryState.mode === "delivery") {
    lines.push(`Delivery Charge: ${totals.deliveryCharge === 0 ? "FREE" : fmtPrice(totals.deliveryCharge)}`);
  }
  lines.push(`GST (5%): ${fmtPrice(totals.gst)}`);
  lines.push(`*Total Payable: ${fmtPrice(totals.total)}*`);
  lines.push("Payment Note: Please share official outlet QR code for payment.");
  if (p.notes) lines.push(`Cooking Notes: ${p.notes}`);
  return lines.join("\n");
}

function showOrderStatus(type, htmlContent) {
  const el = document.getElementById("cartOrderStatus");
  if (!el) return;
  el.className = `form-status show ${type}`;
  el.innerHTML = htmlContent;
}

let lastOrderTicketText = "";
async function submitDeliveryOrder(channel) {
  const outletKey = deliveryState.checkoutOutlet;
  const contact = getOutletContact(outletKey);
  const totals = calcOrderTotals(outletKey);
  const p = collectDeliveryPayload();
  const err = validateDeliveryOrder(outletKey, p);
  if (err) {
    showOrderStatus("err", escapeHtml(err));
    return;
  }

  const orderRef = "ORD-" + Date.now().toString(36).slice(-5).toUpperCase();
  const ticket = buildOrderTicketText(orderRef, outletKey, p, totals);
  lastOrderTicketText = ticket;

  try {
    const history = JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) || "[]");
    history.unshift({
      orderRef,
      outlet: contact.name,
      mode: deliveryState.mode,
      total: totals.total,
      itemCount: totals.itemCount,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(history.slice(0, 15)));
  } catch (_) {}

  const hook = typeof SITE_CONFIG !== "undefined" ? String(SITE_CONFIG.bookingWebhookUrl || "").trim() : "";
  if (/^https:\/\/script\.google\.com\/macros\/s\//.test(hook)) {
    fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "customerOrder",
        orderRef,
        outlet: contact.name,
        mode: deliveryState.mode,
        ...p,
        items: totals.items,
        subtotal: totals.subtotal,
        packagingCharge: totals.packagingCharge,
        deliveryCharge: totals.deliveryCharge,
        gst: totals.gst,
        total: totals.total
      })
    }).catch(() => {});
  }

  if (channel === "whatsapp") {
    const digits = String(contact.whatsappE164 || "").replace(/\D/g, "");
    const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(ticket)}`;
    if (typeof window !== "undefined" && window.open) {
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
    showOrderStatus(
      "ok",
      `Order <strong>${escapeHtml(orderRef)}</strong> (${fmtPrice(totals.total)} incl. 5% GST) prepared in WhatsApp for <strong>${escapeHtml(contact.name)}</strong> (${escapeHtml(contact.phoneDisplay)}). <button type="button" class="btn btn-outline btn-sm" style="margin-left:8px;" onclick="copyTextSafe(lastOrderTicketText).then(ok => showToast(ok ? 'Order ticket copied' : 'Copy blocked'))">Copy Ticket Again</button>`
    );
    clearOutletCart(outletKey);
    return;
  }

  if (channel === "email") {
    const subject = encodeURIComponent(`${contact.name} ${deliveryState.mode.toUpperCase()} Order (${orderRef}) — ${p.name}`);
    const body = encodeURIComponent(ticket.replace(/\*/g, ""));
    if (typeof window !== "undefined" && window.location) {
      window.location.href = `mailto:${contact.email}?subject=${subject}&body=${body}`;
    }
    showOrderStatus(
      "ok",
      `Order <strong>${escapeHtml(orderRef)}</strong> prepared for email to <strong>${escapeHtml(contact.email)}</strong>.`
    );
    return;
  }

  const copied = typeof copyTextSafe === "function" ? await copyTextSafe(ticket) : false;
  showOrderStatus(
    "ok",
    `Order ticket <strong>${escapeHtml(orderRef)}</strong> (${fmtPrice(totals.total)}) ${copied ? "copied to clipboard" : "prepared"} for <strong>${escapeHtml(contact.name)}</strong> (${escapeHtml(contact.phoneDisplay)}).`
  );
  showToast(`Order ${orderRef} ready`);
}

function initDeliverySystem() {
  loadCartState();
  renderMenuSection();
  if (typeof updateCartFloatingBar === "function") updateCartFloatingBar();

  const pillsWrap = document.getElementById("menuCatPills");
  if (pillsWrap && pillsWrap.addEventListener) {
    pillsWrap.addEventListener("click", e => {
      const btn = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-cat]") : null;
      if (btn) setMenuCategory(btn.dataset.cat);
    });
  }

  const handleMenuClick = e => {
    const btn = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-action]") : null;
    if (!btn || !btn.dataset) return;
    const act = btn.dataset.action;
    const outlet = btn.dataset.outlet;
    if (act === "add-item") addItemToCart(outlet, btn.dataset.item);
    else if (act === "inc-item") adjustCartItemQty(outlet, btn.dataset.line, 1);
    else if (act === "dec-item") adjustCartItemQty(outlet, btn.dataset.line, -1);
    else if (act === "pick-variant") selectMenuVariant(outlet, btn.dataset.item, Number(btn.dataset.vidx));
    else if (act === "preview-dish" && typeof openPosterLightbox === "function") {
      openPosterLightbox(btn.dataset.img, btn.dataset.caption, true);
    }
    else if (act === "switch-prebook") {
      setOrderMode("prebook");
      showToast("Switched to Dine-In Prebook — cocktails unlocked");
    }
  };

  const itemsWrap = document.getElementById("menuItemsWrap");
  if (itemsWrap && itemsWrap.addEventListener) itemsWrap.addEventListener("click", handleMenuClick);

  const cartListWrap = document.getElementById("cartItemsList");
  if (cartListWrap && cartListWrap.addEventListener) cartListWrap.addEventListener("click", handleMenuClick);

  const cartModal = document.getElementById("cartModal");
  if (cartModal && cartModal.addEventListener) {
    cartModal.addEventListener("click", e => {
      if (e.target === cartModal) closeCartModal();
    });
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && cartModal && cartModal.classList.contains("open")) {
        closeCartModal();
      }
    });
  }
}

if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", initDeliverySystem);
}
