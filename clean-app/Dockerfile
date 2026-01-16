FROM node:18-slim

# Install PDF processing tools
RUN apt-get update && apt-get install -y \
    poppler-utils \
    tesseract-ocr \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package.json ./

# Install dependencies
RUN npm install

# Copy app files
COPY . .

# Build
ARG OPENAI_API_KEY=dummy_key_for_build
ENV OPENAI_API_KEY=$OPENAI_API_KEY
RUN npm run build

# Start
ENV PORT=8080
EXPOSE 8080
CMD ["npm", "start"]
