#!/bin/bash

# Navigate to the server directory
cd ~/Bureau/postva/server || exit

# Start the servers in the background
node app.js &
echo "Started app.js"
node sales.js &
echo "Started sales.js"

# Navigate to the React project directory
cd ~/Bureau/postva || exit

# Start the React project
npm start
