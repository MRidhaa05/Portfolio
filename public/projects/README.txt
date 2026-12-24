Pictures of your projects, shown inside their books on the bookshelf.

Make a folder per project (JPG, PNG or WebP, landscape works best, about 1600 px wide):

  projects/my-shop/home.jpg
  projects/my-shop/checkout.jpg

Then list them under that project's `gallery` in src/modules/portfolio/content/profile.ts:

  gallery: [{ src: "/projects/my-shop/home.jpg", caption: "The home page" }]
