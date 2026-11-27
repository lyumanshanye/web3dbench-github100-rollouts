var path = require('path')
var webpack = require('webpack')
var precss = require('precss')
var autoprefixer = require('autoprefixer')

module.exports = {
  entry: path.join(__dirname, 'js/main.js'),
  output: {
    path: path.join(__dirname, 'dist'),
    publicPath: '/web3dbench-github100-rollouts/editing-74b1fd0718ca/site/dist/',
    filename: 'main.js'
  },
  resolve: {
    extensions: ['.js']
  },
  module: {
    loaders: [
      {
        test: /\.json$/,
        loader: 'json'
      }, {
        test: /\.css?$/,
        loader: "style-loader!css-loader!postcss-loader"
      }, {
        test: /\.(png|jpg|svg)?$/,
        loader: "url-loader?name=[path]"
      }, {
        test: /\.js$/,
        loader: "babel-loader",
        exclude: /node_modules/
      }
    ]
  },
  plugins: [
    new webpack.LoaderOptionsPlugin({
      options: {
        babel: {
          presets: ['es2015'],
          plugins: ['transform-runtime']
        },
        postcss: function () {
          return [precss, autoprefixer()]
        }
      }
    }),
    new webpack.optimize.UglifyJsPlugin({
      compress: {
        warnings: false
      },
      output: {
        comments: false
      }
    })
  ]
}
