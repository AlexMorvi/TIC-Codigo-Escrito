const path = require('path');

module.exports = {
  mode: 'production',
  entry: {
    background: './src/background.js',
    contentScript: './src/contentScript.js',
    popup: './src/popup.js',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].bundle.js',
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
        },
      },
    ],
  },
  target: 'webworker',
  optimization: {
    splitChunks: false,
  },
  devtool: 'source-map',
};
