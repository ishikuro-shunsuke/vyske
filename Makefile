.PHONY: install check test dev-frontend dev-api

install:
	cd frontend && npm install
	cd api && npm install

check:
	cd frontend && npm run lint && npm run typecheck && npm run format
	cd api && npm run lint && npm run typecheck && npm run format

test:
	cd frontend && npm run test
	cd api && npm run test

dev-frontend:
	cd frontend && npm run dev

dev-api:
	cd api && npm run dev
