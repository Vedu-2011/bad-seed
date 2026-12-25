// The server reads public-data/live/*.json with fs at request time, so ship those files with every route.
export default { reactStrictMode: true, outputFileTracingIncludes: { "/**": ["./public-data/live/*.json", "./public-data/sample/*.json"] } };
