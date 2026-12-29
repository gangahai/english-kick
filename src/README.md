# בניית vq3d.js
הקובץ `../vq3d.js` נבנה מ-`vq3d.js` שכאן עם three 0.180 (ו-esbuild או rolldown):

    npm i three@0.180 esbuild
    npx esbuild src/vq3d.js --bundle --minify --format=iife --global-name=VQ3D --outfile=vq3d.js
