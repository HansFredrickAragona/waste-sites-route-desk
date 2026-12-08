# Laravel learning guide — rebuilding the outreach Meetings app

This is a **learning and rebuild guide**, not a replacement plan. The working app
in this repository is still the plain PHP API in this folder plus the Vue client in
`../../outreach-tracker-vue/`. Nothing here is deployed, and the existing app should
keep running while you practise Laravel in a separate folder.

Target: **Laravel 13.x** (current stable, requires PHP 8.3+). This machine already
has PHP 8.3.37 at `C:\Users\Admin\tools\php-8.3.37\php.exe`.

---

## 1. What you are rebuilding

The meeting app is deliberately small: one barangay roster, one meetings table, and
seven API operations.

| Current endpoint | Method | Laravel target |
| --- | --- | --- |
| `/api/health` | GET | closure route or `HealthController` |
| `/api/state` | GET | `StateController` (`barangays`, `meetings`, `counts`) |
| `/api/meetings` | GET | `MeetingController@index` |
| `/api/meetings` | POST | `MeetingController@store` |
| `/api/meetings/{id}` | PUT | `MeetingController@update` |
| `/api/meetings/{id}` | DELETE | `MeetingController@destroy` |
| `/api/meetings/merge` | POST | `MeetingController@merge` |

Current PHP files map like this:

| Plain PHP today | Laravel equivalent |
| --- | --- |
| `db.php` | `config/database.php` + `.env` |
| `schema.sqlite.sql` / `schema.postgres.sql` | `database/migrations/*` |
| `seed.php` | `database/seeders/*` or an Artisan command |
| `public/index.php` routing | `routes/api.php` |
| validation inside `db.php` | `app/Http/Requests/*` |
| JSON shaping in `public/index.php` | `app/Http/Resources/*` or model `toArray()` |

Learn the request lifecycle first:
<https://laravel.com/docs/13.x/lifecycle>

---

## 2. Install Composer and create the project

Composer is not installed on this machine yet.

1. Install Composer for Windows from <https://getcomposer.org/download/>.
   The Windows installer is the easiest option.
2. Verify:

```powershell
composer --version
php --version
```

If `php` is not on `PATH`, add `C:\Users\Admin\tools\php-8.3.37` to your user
`PATH`, or run Composer with that PHP explicitly.

Create the app **outside** the current API folder, for example:

```powershell
cd C:\Users\Admin\OneDrive\Desktop\CODE
composer create-project laravel/laravel outreach-tracker-laravel
cd outreach-tracker-laravel
```

Add API routing:

```powershell
php artisan install:api
```

That creates `routes/api.php` and installs Sanctum. You do not need Sanctum yet;
it is fine to leave it installed for later authentication.

Official setup docs:
<https://laravel.com/docs/13.x/installation>

---

## 3. Configure the database

Laravel uses SQLite by default. That matches the current local app.

```powershell
New-Item database\database.sqlite -ItemType File -Force
```

In `.env`:

```dotenv
DB_CONNECTION=sqlite
```

For Postgres later, change only `.env`:

```dotenv
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=outreach_tracker
DB_USERNAME=postgres
DB_PASSWORD=your-password
```

Docs:
- Database: <https://laravel.com/docs/13.x/database>
- Migrations: <https://laravel.com/docs/13.x/migrations>
- Queries: <https://laravel.com/docs/13.x/queries>

---

## 4. Create the models and migrations

```powershell
php artisan make:model Barangay -m
php artisan make:model Meeting -m
```

`database/migrations/*_create_barangays_table.php`:

```php
Schema::create('barangays', function (Blueprint $table) {
    $table->id();
    $table->string('number')->nullable()->unique();
    $table->string('name');
    $table->string('email')->default('');
    $table->string('barangay_phone')->default('');
    $table->string('punong_name')->default('');
    $table->string('punong_phone')->default('');
    $table->string('email_sent')->default('');
    $table->string('text_sent')->default('');
    $table->string('replied')->default('');
    $table->string('has_meeting')->default('No');
    $table->string('meeting_override')->default('');
    $table->timestampsTz();
});
```

`database/migrations/*_create_meetings_table.php`:

```php
Schema::create('meetings', function (Blueprint $table) {
    $table->id();
    $table->foreignId('barangay_id')->constrained()->cascadeOnDelete();
    $table->string('barangay_name');
    $table->string('meeting_date')->default('');
    $table->string('meeting_time')->default('');
    $table->string('status')->default('Not set');
    $table->text('remark')->default('');
    $table->unsignedInteger('version')->default(1);
    $table->timestampsTz();
    $table->index('status');
});
```

Why keep `meeting_date` and `meeting_time` as strings? The current CSV and Vue client
store values such as `3:00 PM` and optional blank dates. Changing them to `date`/`time`
columns is possible, but it would force a data-conversion decision. For the first
Laravel version, preserve the existing shape.

Models:

```php
class Barangay extends Model
{
    protected $fillable = [
        'number', 'name', 'email', 'barangay_phone', 'punong_name',
        'punong_phone', 'email_sent', 'text_sent', 'replied',
        'has_meeting', 'meeting_override',
    ];

    public function meetings()
    {
        return $this->hasMany(Meeting::class);
    }
}
```

```php
class Meeting extends Model
{
    protected $fillable = [
        'barangay_id', 'barangay_name', 'meeting_date',
        'meeting_time', 'status', 'remark', 'version',
    ];

    protected $casts = [
        'barangay_id' => 'integer',
        'version' => 'integer',
    ];

    public function barangay()
    {
        return $this->belongsTo(Barangay::class);
    }
}
```

Docs:
- Eloquent: <https://laravel.com/docs/13.x/eloquent>
- Relationships: <https://laravel.com/docs/13.x/eloquent-relationships>

---

## 5. Add validation with Form Requests

```powershell
php artisan make:request StoreMeetingRequest
php artisan make:request UpdateMeetingRequest
```

`app/Http/Requests/StoreMeetingRequest.php`:

```php
public function authorize(): bool
{
    return true;
}

public function rules(): array
{
    return [
        'barangay_id' => ['required', 'integer', 'exists:barangays,id'],
        'meeting_date' => ['nullable', 'regex:/^\d{4}-\d{2}-\d{2}$/'],
        'meeting_time' => ['nullable', 'string', 'max:40'],
        'status' => ['required', 'in:Scheduled,Complete,Not set'],
        'remark' => ['nullable', 'string'],
    ];
}
```

For `UpdateMeetingRequest`, add:

```php
'version' => ['required', 'integer'],
```

Laravel returns `422` automatically when validation fails, which matches the current API.

Docs:
- Validation: <https://laravel.com/docs/13.x/validation>
- Form requests: <https://laravel.com/docs/13.x/validation#form-request-validation>

---

## 6. Write the controller

```powershell
php artisan make:controller Api/MeetingController
php artisan make:controller Api/StateController
```

`app/Http/Controllers/Api/MeetingController.php`:

```php
public function index()
{
    return Meeting::query()
        ->orderByDesc('meeting_date')
        ->orderByDesc('meeting_time')
        ->orderByDesc('id')
        ->get();
}

public function store(StoreMeetingRequest $request)
{
    $data = $request->validated();
    $barangay = Barangay::findOrFail($data['barangay_id']);

    $meeting = Meeting::create([
        ...$data,
        'barangay_name' => $barangay->name,
    ]);

    return response()->json(['meeting' => $meeting], 201);
}

public function update(UpdateMeetingRequest $request, Meeting $meeting)
{
    if ((int) $request->version !== $meeting->version) {
        return response()->json([
            'error' => 'This meeting changed elsewhere. Refresh and try again.',
        ], 409);
    }

    $data = $request->validated();
    $barangay = Barangay::findOrFail($data['barangay_id']);

    $meeting->update([
        ...$data,
        'barangay_name' => $barangay->name,
        'version' => $meeting->version + 1,
    ]);

    return response()->json(['meeting' => $meeting->fresh()]);
}

public function destroy(UpdateMeetingRequest $request, Meeting $meeting)
{
    if ((int) $request->version !== $meeting->version) {
        return response()->json([
            'error' => 'This meeting changed elsewhere. Refresh and try again.',
        ], 409);
    }

    $meeting->delete();

    return response()->json(['deleted' => $meeting->id]);
}

public function merge(Request $request)
{
    $data = $request->validate([
        'source_id' => ['required', 'integer', 'exists:meetings,id'],
        'target_id' => ['required', 'integer', 'exists:meetings,id'],
    ]);

    $source = Meeting::findOrFail($data['source_id']);
    $target = Meeting::findOrFail($data['target_id']);

    abort_unless($source->barangay_id === $target->barangay_id, 422,
        'Meetings must belong to the same barangay.');

    $remarks = array_values(array_unique(array_filter([
        trim($target->remark),
        trim($source->remark),
    ])));

    $target->update([
        'remark' => implode("\n", $remarks),
        'version' => $target->version + 1,
    ]);
    $source->delete();

    return response()->json(['meeting' => $target->fresh()]);
}
```

`StateController`:

```php
public function __invoke()
{
    $meetings = Meeting::query()
        ->orderByDesc('meeting_date')
        ->orderByDesc('meeting_time')
        ->orderByDesc('id')
        ->get();

    $counts = [
        'total' => $meetings->count(),
        'Scheduled' => $meetings->where('status', 'Scheduled')->count(),
        'Complete' => $meetings->where('status', 'Complete')->count(),
        'Not set' => $meetings->where('status', 'Not set')->count(),
    ];

    return response()->json([
        'barangays' => Barangay::query()
            ->orderByRaw('CAST(number AS INTEGER)')
            ->orderBy('name')
            ->get(),
        'meetings' => $meetings,
        'counts' => $counts,
    ]);
}
```

Docs:
- Controllers: <https://laravel.com/docs/13.x/controllers>
- Responses: <https://laravel.com/docs/13.x/responses>

---

## 7. Register the routes

`routes/api.php`:

```php
use App\Http\Controllers\Api\MeetingController;
use App\Http\Controllers\Api\StateController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => [
    'ok' => true,
    'driver' => config('database.default'),
]);

Route::get('/state', StateController::class);

Route::get('/meetings', [MeetingController::class, 'index']);
Route::post('/meetings', [MeetingController::class, 'store']);
Route::put('/meetings/{meeting}', [MeetingController::class, 'update']);
Route::delete('/meetings/{meeting}', [MeetingController::class, 'destroy']);
Route::post('/meetings/merge', [MeetingController::class, 'merge']);
```

Laravel prefixes `routes/api.php` with `/api` automatically. Keep the Vue client's
`base = '/api'` unchanged and point Vite's proxy at the Laravel server.

Docs:
- Routing: <https://laravel.com/docs/13.x/routing>
- Route model binding: <https://laravel.com/docs/13.x/routing#route-model-binding>

---

## 8. Seed from the existing CSVs

The current `seed.php` reads:

- `../../outreach-tracker/data/barangay-status.csv`
- `../../outreach-tracker/data/meetings.csv`

Create an Artisan command:

```powershell
php artisan make:command SeedOutreachData
```

In `app/Console/Commands/SeedOutreachData.php`, use `fgetcsv`, `Barangay::create()`,
and `Meeting::create()`. Reuse the column names already listed in `seed.php`.
Never write back to the CSV files.

Run:

```powershell
php artisan migrate:fresh --seed
# or
php artisan outreach:seed
```

Docs:
- Artisan console: <https://laravel.com/docs/13.x/artisan>
- Seeding: <https://laravel.com/docs/13.x/seeding>

---

## 9. Allow the Vue client to call Laravel

Laravel 13's API setup and CORS config handle most of this. Check `config/cors.php`:

```php
'paths' => ['api/*'],
'allowed_origins' => ['http://127.0.0.1:5173', 'http://localhost:5173'],
```

Run the API:

```powershell
php artisan serve --host=127.0.0.1 --port=8080
```

Keep the Vue client's Vite proxy pointing at `127.0.0.1:8080`. The same Vue app can
then talk to either the plain PHP API or the Laravel API without frontend changes.

Docs:
- CORS: <https://laravel.com/docs/13.x/routing#cors>
- CSRF: <https://laravel.com/docs/13.x/csrf>

---

## 10. Test the API

Laravel ships with PHPUnit-style tests and `php artisan test`.

```powershell
php artisan make:test MeetingApiTest
```

Example:

```php
public function test_a_meeting_can_be_created(): void
{
    $barangay = Barangay::factory()->create();

    $this->postJson('/api/meetings', [
        'barangay_id' => $barangay->id,
        'status' => 'Not set',
        'meeting_date' => '',
        'meeting_time' => '',
        'remark' => 'Test meeting',
    ])->assertCreated();
}
```

Use `RefreshDatabase` so tests never touch your real SQLite file. Add this to
`phpunit.xml` if needed:

```xml
<env name="DB_CONNECTION" value="sqlite"/>
<env name="DB_DATABASE" value=":memory:"/>
```

Docs:
- Testing: <https://laravel.com/docs/13.x/testing>
- HTTP tests: <https://laravel.com/docs/13.x/http-tests>
- Database testing: <https://laravel.com/docs/13.x/database-testing>

---

## 11. Suggested learning order

Do not read all the docs at once. Build one slice at a time:

1. **Routing + controllers** — make `GET /api/health` and `GET /api/meetings` work.
2. **Migrations + Eloquent** — create the two tables and return rows.
3. **Validation** — add `StoreMeetingRequest` and a `422` test.
4. **CRUD** — create, update, delete one meeting.
5. **Relationship** — load `barangay` from a meeting.
6. **Seeding** — import the two CSVs without editing them.
7. **Optimistic concurrency** — implement the `version` check and `409` response.
8. **Tests** — cover create, stale update, and merge.
9. **Authentication** — only if the app becomes shared; Sanctum is already installed.
10. **Deployment** — only after the local app is stable.

Official docs starting points:

- Installation: <https://laravel.com/docs/13.x/installation>
- Request lifecycle: <https://laravel.com/docs/13.x/lifecycle>
- Routing: <https://laravel.com/docs/13.x/routing>
- Middleware: <https://laravel.com/docs/13.x/middleware>
- Controllers: <https://laravel.com/docs/13.x/controllers>
- Requests: <https://laravel.com/docs/13.x/requests>
- Validation: <https://laravel.com/docs/13.x/validation>
- Database: <https://laravel.com/docs/13.x/database>
- Migrations: <https://laravel.com/docs/13.x/migrations>
- Eloquent: <https://laravel.com/docs/13.x/eloquent>
- API resources: <https://laravel.com/docs/13.x/eloquent-resources>
- Testing: <https://laravel.com/docs/13.x/testing>
- Artisan: <https://laravel.com/docs/13.x/artisan>
- Laravel Bootcamp (guided project): <https://bootcamp.laravel.com/>

---

## 12. Things to preserve while learning

- Keep the vanilla tracker and the plain PHP API runnable during the rebuild.
- Do not overwrite `barangay-status.csv` or `meetings.csv`.
- Keep the live SQLite database and `.env` out of Git.
- Preserve the meeting fields and statuses: `Scheduled`, `Complete`, `Not set`.
- Keep the optimistic `version` check; it prevents two tabs from silently
  overwriting each other.
- Do not add authentication or cloud sync just because Laravel makes it easy. The
  current app is a local single-user workspace.

When the Laravel version can serve `GET /api/state` with the same counts and the Vue
Meetings board works against it, you will have covered most of what a small Laravel
API needs.
