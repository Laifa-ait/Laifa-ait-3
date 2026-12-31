declare module "js-yaml" {
  interface JsYamlModule {
    load(input: string): unknown;
  }

  const jsYaml: JsYamlModule;
  export default jsYaml;
  export const load: (input: string) => unknown;
}
