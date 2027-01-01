# TalentBrains

TalentBrains helps people find jobs and helps companies find the right people.

![TalentBrains landing page](docs/landing.webp)

Each job and candidate pair gets a match score based on skills, experience, location and salary.

## Features

**For talents**

- Create a profile with your skills and experience
- Browse jobs and see how well each one fits you
- Apply and follow your applications

**For companies**

- Post and manage jobs
- See the candidates who best match each job
- Review applicants and view hiring analytics

## Built with

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI
- **Database and login:** Supabase

## Getting started

You need Node.js 18+, Python 3.10+ and a [Supabase](https://supabase.com) project with the TalentBrains tables. The database schema is not included in this repo.

### 1. Get the code

```bash
git clone https://github.com/sohayb-elbakali/talentbrains-pro.git
cd talentbrains-pro
```

### 2. Add your Supabase keys

Create `frontend/.env.local`:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

Create `backend/.env`:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_service_role_key
DEBUG=true
```

Keep the service role key private and never use it in the frontend. `DEBUG=true` turns on the API docs; leave it out in production.

### 3. Start the backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

To run the backend in Docker instead, use `docker-compose up -d backend` from the project root.

### 4. Start the frontend

In a second terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The API runs at http://localhost:8000, with docs at http://localhost:8000/docs.

## Useful commands

| Folder | Command | What it does |
|--------|---------|--------------|
| `frontend` | `npm run build` | Build for production |
| `frontend` | `npm run lint` | Check the code style |
| `frontend` | `npm run test` | Run the tests |
| `backend` | `pip install -r requirements-dev.txt` | Install the test tools |
| `backend` | `pytest` | Run the tests |

## Project structure

```
frontend/   The website
backend/    The API and match scoring
docs/       Images and design files
```

See [backend/README.md](backend/README.md) for more about the API.

## Contributing

Pull requests are welcome.

## License

MIT
