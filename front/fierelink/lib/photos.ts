/**
 * Free photos of Corsican fairs used as festive backgrounds (doc/maquette-ui-ux/README.md).
 * They are published under Creative Commons Attribution-ShareAlike: every page that shows one
 * must show its credit too (PhotoCredit).
 */
export type Photo = {
  src: string;
  /** What the photo shows, for the credit line. */
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
};

const BY_SA_3 = { license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" };
const BY_SA_4 = { license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" };

export const photos = {
  vezzaniFete: {
    src: "/photos/vezzani-fete-du-bois-2016.jpg",
    title: "Vezzani, fête du bois 2016",
    author: "Pierre Bona",
    ...BY_SA_4,
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vezzani_garde_r%C3%A9publicaine_%C3%A0_la_f%C3%AAte_du_bois_2016.jpg",
  },
  vezzaniPanorama: {
    src: "/photos/vezzani-panorama.jpg",
    title: "Vezzani",
    author: "Pierre Bona",
    ...BY_SA_3,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Vezzani_panorama_village.jpg",
  },
  aregnoFoire: {
    src: "/photos/aregno-foire-amandula-2013.jpg",
    title: "Aregno, foire Amandula 2013",
    author: "Pierre Bona",
    ...BY_SA_3,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Aregno_foire_Amandula_2013.jpg",
  },
  venacoStand: {
    src: "/photos/venaco-foire-2016-stand.jpg",
    title: "Venaco, foire 2016",
    author: "Pierre Bona",
    ...BY_SA_3,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Venaco_foire_2016_stand_Rossi_Gal%C3%A9ria.jpg",
  },
} satisfies Record<string, Photo>;
