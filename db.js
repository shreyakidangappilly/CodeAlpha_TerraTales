const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync('terratales.db');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  price REAL NOT NULL,
  category TEXT,
  region TEXT,
  craft TEXT,
  artisans TEXT,
  story TEXT,
  making_steps TEXT,
  image TEXT,
  stock INTEGER DEFAULT 10
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  total REAL NOT NULL,
  address TEXT NOT NULL,
  status TEXT DEFAULT 'Placed',
  payment_method TEXT,
  payment_status TEXT,
  payment_ref TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  price REAL NOT NULL
);
`);
// Adds the admin flag (safe to run many times; it skips if the column already exists)
try {
  db.exec('ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0');
} catch (e) {}
const products = [
  {
    name: 'Blue Pottery Mug',
    description: 'A hand-painted mug in the classic Jaipur blue and white style.',
    price: 349, category: 'Pottery & Ceramics', region: 'Rajasthan',
    craft: 'Jaipur Blue Pottery', artisans: 'Blue pottery artisans of Jaipur',
    story: 'Jaipur blue pottery is unusual because it uses no clay. Artisans shape a dough of quartz powder, powdered glass and multani mitti (fuller earth), then paint it by hand.',
    steps: 'Mix quartz powder, glass and multani mitti into a dough|Press the dough into moulds and let it dry|Hand-paint the design with cobalt blue|Glaze the mug and fire it in a kiln',
    image: '/images/blue-pottery-mug.jpg', stock: 25
  },
  {
    name: 'Meenakari Earrings',
    description: 'Lightweight earrings with colourful hand-set enamel work.',
    price: 599, category: 'Jewellery', region: 'Rajasthan',
    craft: 'Meenakari', artisans: 'Meenakari artisans of Jaipur',
    story: 'Meenakari is the art of fusing coloured enamel onto metal, and Jaipur is one of its best-known centres. Every piece is shaped, coloured and fired by hand.',
    steps: 'Shape and engrave the metal base|Fill the engraved design with coloured enamel|Fire it so the enamel melts and sets|Polish the piece and fit the earring hooks',
    image: '/images/meenakari-earrings.jpg', stock: 20
  },
  {
    name: 'Warli Art Wall Hanging',
    description: 'A hand-painted Warli scene on canvas, ready to hang.',
    price: 1299, category: 'Home Decor', region: 'Maharashtra',
    craft: 'Warli Painting', artisans: 'Warli artists of Maharashtra',
    story: 'Warli painting comes from the Warli community of Maharashtra. Simple circles, triangles and squares in white show scenes of dance, farming and village life.',
    steps: 'Prepare the canvas in an earthy red-brown tone|Draw the figures in white using simple shapes|Add scenes of dance, harvest and village life|Let the painting dry and frame it',
    image: '/images/warli-wall-hanging.jpg', stock: 8
  },
  {
    name: 'Warli Painted Tray',
    description: 'A wooden serving tray hand-painted with a Warli village scene.',
    price: 499, category: 'Home Decor', region: 'Maharashtra',
    craft: 'Warli Painting', artisans: 'Warli artists of Maharashtra',
    story: 'The same Warli patterns that were once painted on mud walls now decorate everyday objects like this tray, carrying the tradition into modern homes.',
    steps: 'Sand and prepare the wooden tray|Paint the background colour|Draw the Warli figures in white|Seal the tray with a protective finish',
    image: '/images/warli-tray.jpg', stock: 18
  },
  {
    name: 'Terracotta Bankura Horse',
    description: 'A hand-shaped terracotta horse with a long arched neck.',
    price: 799, category: 'Pottery & Ceramics', region: 'West Bengal',
    craft: 'Bankura Terracotta', artisans: 'Potters of Bankura',
    story: 'The terracotta horse from Bankura in West Bengal is one of the most recognised symbols of Bengal clay craft. Potters build it by hand, part by part.',
    steps: 'Shape the body, neck and legs from clay by hand|Join the parts and smooth the surface|Dry the horse slowly in the shade|Fire it in a kiln until it turns a deep terracotta red',
    image: '/images/bankura-horse.jpg', stock: 12
  },
  {
    name: 'Kantha Table Runner',
    description: 'A table runner decorated with rows of hand-stitched kantha embroidery.',
    price: 699, category: 'Handwoven Crafts', region: 'West Bengal',
    craft: 'Kantha Embroidery', artisans: 'Kantha embroiderers of Bengal',
    story: 'Kantha is a running-stitch embroidery from Bengal, traditionally made by stitching layers of old cloth together into something new and beautiful.',
    steps: 'Layer the cloth and press it flat|Mark the motifs on the fabric|Stitch the design in rows of running stitch|Wash and finish the edges',
    image: '/images/kantha-runner.jpg', stock: 15
  },
  {
    name: 'Madhubani Painting',
    description: 'A hand-painted Madhubani artwork with fine line work and rich colour.',
    price: 1099, category: 'Home Decor', region: 'Bihar',
    craft: 'Madhubani Painting', artisans: 'Madhubani artists of Mithila',
    story: 'Madhubani painting comes from the Mithila region of Bihar and was traditionally painted on the walls of homes for festivals and weddings. Fine lines and fully filled patterns are its signature.',
    steps: 'Sketch the outline of the design|Fill the shapes with bright colours|Add the double outline and fine patterns|Dry the painting and finish it',
    image: '/images/madhubani-painting.jpg', stock: 10
  },
  {
    name: 'Sikki Grass Basket',
    description: 'A golden coiled basket woven from sikki grass.',
    price: 549, category: 'Handwoven Crafts', region: 'Bihar',
    craft: 'Sikki Grass Craft', artisans: 'Sikki craftswomen of Mithila',
    story: 'Sikki grass baskets are made in the Mithila region of Bihar, where golden grass is dried, dyed and coiled by hand into baskets and boxes.',
    steps: 'Gather and dry the sikki grass|Dye some of the grass in bright colours|Coil the grass and bind it with thin strands|Shape the basket and trim the edges',
    image: '/images/sikki-basket.jpg', stock: 16
  },
  {
    name: 'Channapatna Wooden Toy Set',
    description: 'A set of smooth wooden toys finished in bright natural lacquer.',
    price: 649, category: 'Home Decor', region: 'Karnataka',
    craft: 'Channapatna Toys', artisans: 'Toy makers of Channapatna',
    story: 'Channapatna in Karnataka is known as the toy town. Wood is turned on a lathe and coloured with lac, a natural lacquer, as it spins.',
    steps: 'Season the wood until it is ready to turn|Shape the toy on a spinning lathe|Press coloured lac onto the wood while it spins|Polish the toy until it shines',
    image: '/images/channapatna-toys.jpg', stock: 14
  },
  {
    name: 'Channapatna Lacquer Bangles',
    description: 'Colourful wooden bangles finished with smooth lacquer.',
    price: 399, category: 'Jewellery', region: 'Karnataka',
    craft: 'Channapatna Lacquerware', artisans: 'Lacquerware artisans of Channapatna',
    story: 'The same lacquer technique used for Channapatna toys is also used to make light, colourful bangles that are comfortable to wear every day.',
    steps: 'Turn the wood into smooth rings on a lathe|Apply coloured lac while the ring spins|Add stripes and patterns in other colours|Polish the bangles until glossy',
    image: '/images/channapatna-bangles.jpg', stock: 30
  },
  {
    name: 'Thanjavur Dancing Doll',
    description: 'A traditional head-nodding doll that sways when touched.',
    price: 599, category: 'Home Decor', region: 'Tamil Nadu',
    craft: 'Thanjavur Dancing Dolls', artisans: 'Doll makers of Thanjavur',
    story: 'The Thanjavur dancing doll nods and sways because of its rounded base and carefully balanced body, a skill passed down among craftspeople in Tamil Nadu.',
    steps: 'Mould the head and body parts|Fix the parts onto a rounded balancing base|Paint the doll in bright traditional colours|Dry it and test its sway',
    image: '/images/thanjavur-doll.jpg', stock: 20
  },
  {
    name: 'Palmyra Leaf Basket',
    description: 'A sturdy basket hand-woven from palmyra palm leaves.',
    price: 449, category: 'Handwoven Crafts', region: 'Tamil Nadu',
    craft: 'Palmyra Leaf Weaving', artisans: 'Palmyra weavers of Tamil Nadu',
    story: 'Palmyra palm leaves are a traditional material in Tamil Nadu. Craftspeople dry, split and dye the leaves before weaving them into baskets.',
    steps: 'Cut and dry the palmyra leaves|Split the leaves into thin strips|Dye some strips for the pattern|Weave the strips into a basket and finish the rim',
    image: '/images/palmyra-basket.jpg', stock: 22
  },
  {
    name: 'Kathakali Face Mask Wall Hanging',
    description: 'A painted Kathakali face mask in bold colours, made to hang on a wall.',
    price: 899, category: 'Home Decor', region: 'Kerala',
    craft: 'Kathakali Crafts', artisans: 'Kathakali craft artisans of Kerala',
    story: 'Kathakali is Kerala classical dance-drama, famous for its bold face painting and towering headdresses. Colours show the type of character, such as green for noble heroes.',
    steps: 'Carve or mould the face and smooth the surface|Prepare the surface for painting|Paint the face in the colours of the chosen character|Add the headdress details and finishing touches',
    image: '/images/kathakali-mask.jpg', stock: 9
  },
  {
    name: 'Kathakali Wooden Figurine',
    description: 'A hand-painted wooden figurine of a Kathakali dancer in full costume.',
    price: 749, category: 'Home Decor', region: 'Kerala',
    craft: 'Kathakali Crafts', artisans: 'Kathakali craft artisans of Kerala',
    story: 'This figurine captures a Kathakali performer in the costume and headdress that make the dance-drama so striking, carved and painted piece by piece.',
    steps: 'Carve the figure from wood|Sand it smooth|Paint the face and costume in traditional colours|Fix the headdress and add the final details',
    image: '/images/kathakali-figurine.jpg', stock: 12
  }
];

const count = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;

if (count === 0) {
  const insert = db.prepare(`
    INSERT INTO products
      (name, description, price, category, region, craft, artisans, story, making_steps, image, stock)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN');
  try {
    for (const p of products) {
      insert.run(
        p.name, p.description, p.price, p.category, p.region,
        p.craft, p.artisans, p.story, p.steps, p.image, p.stock
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = db;