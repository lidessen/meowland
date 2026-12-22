/** The bundler publishes an imported font file and returns its URL. */
declare module "*.woff2" {
  const url: string;
  export default url;
}

/** The bundler publishes an imported image file and returns its URL. */
declare module "*.svg" {
  const url: string;
  export default url;
}

declare module "*.jpg" {
  const url: string;
  export default url;
}
declare module "*.wav" {
  const url: string;
  export default url;
}
declare module "*.mp4" {
  const url: string;
  export default url;
}
