# MedLog AI

## Backend

```bash
cd Back
conda env create -f environment.yml
conda activate medlog-backend
cp .env.example .env
python manage.py migrate
python manage.py runserver
```

## Frontend

```bash
cd Front
conda env create -f environment.yml
conda activate medlog-frontend
npm install
npm run dev
```