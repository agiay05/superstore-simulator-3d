FROM node:22-alpine AS build
WORKDIR /app
COPY . .
RUN npm install && npm run build -w shared && npm run build -w server
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
EXPOSE 2567
CMD ["npm","run","start","-w","server"]
