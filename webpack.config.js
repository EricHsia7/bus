const path = require('path');
const fs = require('fs');
const webpack = require('webpack');
const MinimizerPlugin = require('minimizer-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const RemoveEmptyScriptsPlugin = require('webpack-remove-empty-scripts');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const WorkboxPlugin = require('workbox-webpack-plugin');
const { SubresourceIntegrityPlugin } = require('webpack-subresource-integrity');
const postcssColorMixFunction = require('@csstools/postcss-color-mix-function');
const { Hasher } = require('./hasher');
const { ErrorCodePlugin, PostCssOptimizationPlugin, BundleStatsMarkdownPlugin, MangleCssNamespacePlugin } = require('@erichsia7/webpack-plugins');
const splashScreenHTML = require('./dist/splash-screen/html.json');
const thisVersion = require('./dist/version.json');

module.exports = (env, argv) => {
  return {
    plugins: [
      new RemoveEmptyScriptsPlugin(),
      new MiniCssExtractPlugin({
        filename: '[contenthash].css',
        runtime: false
      }),
      new MangleCssNamespacePlugin({
        prefixes: ['css_', 'b-css-', 'b-cssvar-'],
        mangleCssVariables: true,
        emitManifest: true
      }),
      new webpack.DefinePlugin({
        'process.env': {
          HASH: JSON.stringify(thisVersion.hash),
          FULL_HASH: JSON.stringify(thisVersion.full_hash),
          BRANCH_NAME: JSON.stringify(thisVersion.branch_name),
          TIME_STAMP: JSON.stringify(thisVersion.timestamp),
          SPLASH_SCREEN_HTML: JSON.stringify(splashScreenHTML.html)
        }
      }),
      new HtmlWebpackPlugin({
        template: './src/index.html', // Path to your custom HTML template file
        inject: 'head',
        minify: {
          collapseWhitespace: true,
          keepClosingSlash: true,
          removeComments: true,
          removeRedundantAttributes: false,
          removeScriptTypeAttributes: false,
          removeStyleLinkTypeAttributes: false,
          useShortDoctype: false,
          minifyJS: true // This option minifies inline JavaScript
        }
      }),
      new WorkboxPlugin.GenerateSW({
        clientsClaim: true,
        skipWaiting: true,
        exclude: [/\.map$/, /\.erm$/, /LICENSE\.txt$/, /css-mangle-manifest\.json$/],
        include: [/\.js|css|png$/, /index\.html$/],
        cacheId: 'bus',
        navigateFallback: './index.html',
        navigateFallbackDenylist: [/\/[^\/]+\.(?!(html$))[^\/.]{0,}$/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets'
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-resources'
            }
          },
          {
            urlPattern: /\/icons\/[a-z0-9\-]+\.png$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'icons'
            }
          },
          {
            urlPattern: /^https:\/\/erichsia7.github.io\/bus-map\/tiles\/[0-9]+\/[0-9]+\/[0-9]+\.webp/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-raster-tiles',
              matchOptions: {
                ignoreSearch: false
              },
              expiration: {
                purgeOnQuotaError: true
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/erichsia7.github.io\/bus-map\/tiles\/[0-9]+\/[0-9]+\/[0-9]+\.gz/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-vector-tiles',
              matchOptions: {
                ignoreSearch: false
              },
              expiration: {
                purgeOnQuotaError: true
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/erichsia7.github.io\/bus-map\/labels\/[0-9]+\/[0-9]+\/[0-9]+\.gz/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-labels',
              matchOptions: {
                ignoreSearch: false
              },
              expiration: {
                purgeOnQuotaError: true
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/erichsia7.github.io\/bus-map\/glyphs\/(glyphs-[0-9]+|index)\.gz/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-glyphs',
              matchOptions: {
                ignoreSearch: false
              },
              expiration: {
                purgeOnQuotaError: true
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/erichsia7.github.io\/bus-map-routes\/routes\/[0-9]+\/[0-9]+\/[0-9]+\.gz/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-routes',
              matchOptions: {
                ignoreSearch: false
              },
              expiration: {
                purgeOnQuotaError: true
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          }
        ]
      }),
      new SubresourceIntegrityPlugin({
        hashFuncNames: ['sha512'], // Hash algorithms
        enabled: true
      }),
      new BundleStatsMarkdownPlugin()
    ],
    target: ['web', 'es6'], // Target the browser environment (es6 is the default for browsers)
    mode: 'production', // Set the mode to 'production' or 'development'
    entry: './src/index.ts', // Entry point of your application
    output: {
      filename: '[contenthash].js', // Output bundle filename
      hashFunction: Hasher,
      path: path.resolve(__dirname, 'dist'), // Output directory for bundled files
      publicPath: './',
      crossOriginLoading: 'anonymous', // Required for SRI
      library: {
        name: 'bus',
        type: 'umd',
        umdNamedDefine: true,
        export: 'default'
      }
    },
    module: {
      rules: [
        {
          test: /\.js|ts|jsx|tsx$/, // Use babel-loader for TypeScript files
          exclude: [/node_modules/, /index\.html/, /\.(glsl|vert|frag)$/],
          use: {
            loader: 'babel-loader',
            options: {
              presets: [
                [
                  '@babel/preset-env',
                  {
                    modules: false,
                    exclude: ['@babel/plugin-transform-regenerator', '@babel/plugin-transform-template-literals', '@babel/plugin-transform-for-of']
                  }
                ],
                [
                  '@babel/preset-typescript',
                  {
                    onlyRemoveTypeImports: false
                  }
                ]
              ],
              plugins: ['@babel/plugin-transform-runtime'],
              assumptions: {
                constantReexports: true
              }
            }
          }
        },
        {
          test: /\.css$/,
          use: [MiniCssExtractPlugin.loader, 'css-loader']
        },
        {
          test: /\.(glsl|vert|frag)$/,
          use: {
            loader: 'webpack-glsl-minify',
            options: {
              output: 'source', // Ensures compatibility with asset/source
              stripComments: true,
              preserveDefines: true,
              preserveUniforms: true,
              preserveVariables: true
            }
          }
        }
      ]
    },
    resolve: {
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.css'], // File extensions to resolve
      mainFields: ['browser', 'module', 'main']
    },
    optimization: {
      minimize: true,
      minimizer: [
        new ErrorCodePlugin(),
        new MinimizerPlugin({
          test: /\.[cm]?js(\?.*)?$/i,
          minify: MinimizerPlugin.terserMinify,
          extractComments: true,
          minimizerOptions: {
            compress: {
              drop_console: [/* 'log', */ 'assert', 'clear', 'count', 'countReset', 'debug', 'dir', 'dirxml', 'error', 'group', 'groupCollapsed', 'groupEnd', 'info', 'profile', 'profileEnd', 'table', 'time', 'timeEnd', 'timeLog', 'timeStamp', 'trace', 'warn']
            }
          }
        }),
        new PostCssOptimizationPlugin({
          plugins: [postcssColorMixFunction({ preserve: false, enableProgressiveCustomProperties: false })]
        }),
        new MinimizerPlugin({
          test: /\.css(\?.*)?$/i,
          parallel: true,
          minify: {
            implementation: (input, sourceMap) => {
              // Require inside the function for parallel workers.
              const { cssnanoMinify } = require('minimizer-webpack-plugin');
              return cssnanoMinify(input, sourceMap, {
                options: {
                  discardComments: {
                    removeAll: true
                  }
                }
              });
            }
          }
        })
      ],
      splitChunks: {
        chunks: 'all',
        minSize: 25000,
        maxSize: 51200,
        cacheGroups: {
          default: {
            minChunks: 1,
            priority: -20,
            reuseExistingChunk: true
          }
        }
      },
      avoidEntryIife: true,
      chunkIds: 'deterministic',
      concatenateModules: true,
      innerGraph: true,
      mangleExports: 'size',
      usedExports: true,
      runtimeChunk: 'single'
    },
    devtool: 'source-map',
    devServer: {
      contentBase: path.join(__dirname, 'dist'),
      hot: false
    }
  };
};
