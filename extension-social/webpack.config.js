// webpack.config.js

const path = require('path');

module.exports = {
  entry: './src/background.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'background.bundle.js',
  },
  optimization: {
    splitChunks: false, // Deshabilitar la división de código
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
};
