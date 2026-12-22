.PHONY: help cpp-tools graph-engine-format graph-engine-build graph-engine-test graph-engine-abi graph-engine-abi-check graph-engine-sanitize graph-engine-benchmark graph-engine-benchmark-smoke graph-engine-lab api api-restore api-tools api-build api-format api-format-check api-test api-test-unit api-test-integration api-migration api-migrate web web-build web-format web-format-check web-lint web-test web-e2e web-typecheck docs test lint format format-check quality dev docker-up docker-scan-up docker-down docker-logs docker-test-up docker-test-down docker-build clean start-api watch-api run-web start-full check check-all check-staged affected verify suite quality-baseline quality-rules quality-test hooks contract web-contract-check

.PHONY: api-migrations-check e2e-api e2e-db graph-engine-configure

SOLUTION := Coordina.slnx
API_PROJECT := src/api/Coordina.Api.csproj
API_UNIT_TEST_PROJECT := tests/api-unit/Coordina.Api.Unit.Tests.csproj
API_INTEGRATION_TEST_PROJECT := tests/api-integration/Coordina.Api.Integration.Tests.csproj
QUALITY_PROJECT := tools/quality/Coordina.Quality/Coordina.Quality.csproj
QUALITY_TEST_PROJECT := tests/quality/Coordina.Quality.Tests.csproj
QUALITY := dotnet run --project $(QUALITY_PROJECT) --configuration Release --
API_URL := http://localhost:5050
WEB_DIR := src/web
DOCS_DIR := docs
DOCKER_COMPOSE := docker compose --env-file .env -f docker/compose.yml
DOCKER_COMPOSE_TEST := docker compose -f docker/compose.test.yml
API_IMAGE := coordina-api
POSTGRES_TEST_PORT ?= 5433
export POSTGRES_TEST_PORT
CLAMAV_TEST_PORT ?= 3311
export CLAMAV_TEST_PORT
E2E_API_URL := http://127.0.0.1:5051
E2E_DATABASE := coordina_e2e
# Everything the API under test reads, so a run never depends on .env.
E2E_ENV := POSTGRES_HOST=127.0.0.1 POSTGRES_PORT=$(POSTGRES_TEST_PORT) POSTGRES_DB=$(E2E_DATABASE) POSTGRES_USER=coordina_test POSTGRES_PASSWORD=coordina_test Auth__Issuer=Coordina.Api Auth__Audience=Coordina.Web Auth__SigningKey=end-to-end-tests-only-signing-key-0123456789abcdef Auth__AccessTokenMinutes=15 Auth__RefreshTokenDays=14 RateLimiting__Auth__PermitLimit=10000 FileScanning__Provider=ClamAv FileScanning__Host=127.0.0.1 FileScanning__Port=$(CLAMAV_TEST_PORT)
GRAPH_ENGINE_DIR := src/graph-engine
GRAPH_ENGINE_CONFIG ?= Release
# Keep Windows, Linux and macOS CMake caches separate.
ifeq ($(OS),Windows_NT)
GRAPH_ENGINE_HOST := windows
GRAPH_ENGINE_GENERATOR_ARGS ?= -A x64
GRAPH_ENGINE_BUILD_TYPE_ARGUMENT :=
else
GRAPH_ENGINE_HOST := $(shell uname -s)
GRAPH_ENGINE_GENERATOR_ARGS ?=
GRAPH_ENGINE_BUILD_TYPE_ARGUMENT := -DCMAKE_BUILD_TYPE=$(GRAPH_ENGINE_CONFIG)
endif
GRAPH_ENGINE_BUILD := $(GRAPH_ENGINE_DIR)/bin/make-$(GRAPH_ENGINE_HOST)
GRAPH_ENGINE_SANITIZE_BUILD := $(GRAPH_ENGINE_DIR)/bin/make-sanitized-$(GRAPH_ENGINE_HOST)
# A bare --parallel lets make start one compiler per source file, which can
# exhaust memory on the sanitizer build.
GRAPH_ENGINE_JOBS := $(or $(NUMBER_OF_PROCESSORS),$(shell getconf _NPROCESSORS_ONLN))
# Expand when used so target-specific benchmark sizes are included.
GRAPH_ENGINE_CMAKE = cmake -S "$(GRAPH_ENGINE_DIR)" -B "$(GRAPH_ENGINE_BUILD)" $(GRAPH_ENGINE_GENERATOR_ARGS) $(GRAPH_ENGINE_BUILD_TYPE_ARGUMENT) -DBUILD_TESTING=ON "-DCOORDINA_GRAPH_BENCHMARK_SIZES=$(strip $(sizes))"
CLANG_TOOLS_DIR := .tools/clang
CLANG_TOOLS_REQUIREMENTS := tools/clang/requirements.txt
CLANG_FORMAT := $(CLANG_TOOLS_DIR)/clang_format/data/bin/clang-format

help:
	@echo "Commandes disponibles :"
	@echo "  make dev          Lance l'infra de dev, l'API C# et le front React"
	@echo "  make graph-engine-test Lance les tests natifs du moteur de graphe C++"
	@echo "  make graph-engine-sanitize Lance les tests natifs sous AddressSanitizer et UBSan (Linux)"
	@echo "  make graph-engine-format Formate le C++ du moteur avec clang-format"
	@echo "  make cpp-tools    Installe clang-format et clang-tidy aux versions de tools/clang/requirements.txt"
	@echo "  make graph-engine-abi Regenere contracts/graph-engine-abi.json depuis le header C"
	@echo "  make graph-engine-benchmark Mesure l'analyse de board native (sizes=\"100 1000\" optionnel)"
	@echo "  make graph-engine-lab Mesure la justesse des previsions et des conseils sur des equipes simulees"
	@echo "  make api          Lance l'API C#"
	@echo "  make api-watch    Lance l'API C# en mode watch"
	@echo "  make api-restore  Restaure les dependances .NET"
	@echo "  make api-tools    Restaure les outils .NET locaux"
	@echo "  make api-migration name=Nom  Cree une migration EF Core"
	@echo "  make api-migrations-check Verifie les changements de modele sans migration"
	@echo "  make api-migrate  Applique les migrations EF Core"
	@echo "  make api-test     Lance tous les tests .NET (unitaires + integration)"
	@echo "  make api-test-unit Lance les tests unitaires .NET, sans Docker"
	@echo "  make api-test-integration Lance les tests de l'API sur la base de test (Docker requis)"
	@echo "  make web          Lance le front React"
	@echo "  make web-build    Build le front React"
	@echo "  make web-test     Lance les tests React"
	@echo "  make web-e2e      Lance les tests end-to-end Playwright sur la base de test (args=\"--ui\" optionnel)"
	@echo "  make lint         Lance les linters"
	@echo "  make test         Lance tous les tests"
	@echo "  make docs         Lance la documentation Mintlify"
	@echo "  make quality      Lance format-check, lint, verification des migrations, tests et builds"
	@echo "  make check        Verifie les regles qualite sur tes changements (depuis origin/master)"
	@echo "  make check-all    Verifie les regles qualite sur tout le depot"
	@echo "  make affected     Liste les suites impactees par tes changements, et pourquoi"
	@echo "  make verify       Lance seulement les suites impactees (skip=e2e pour les ignorer)"
	@echo "  make quality-rules Liste les regles qualite et leur raison d'etre"
	@echo "  make quality-baseline Reecrit la baseline des erreurs connues"
	@echo "  make hooks        Active les hooks git (pre-commit et commit-msg)"
	@echo "  make contract     Regenere contracts/openapi.json et les types web apres un changement d'API"
	@echo "  make docker-up    Lance l'infra de dev (PostgreSQL, Adminer) et attend qu'elle soit prete"
	@echo "  make docker-down  Stoppe l'infra de dev, sans perdre les donnees"
	@echo "  make docker-logs  Suit les logs de l'infra de dev"
	@echo "  make docker-test-up Lance la base de test (les cibles de test le font deja)"
	@echo "  make docker-test-down Stoppe et vide la base de test"
	@echo "  make docker-build Construit l'image de production de l'API"
	@echo "  make clean        Supprime les conteneurs, volumes et images Docker, donnees de dev comprises"

# clang-format and clang-tidy at the versions the quality tool expects, so
# every machine formats and analyses the C++ the same way. The copy of the
# requirements records what is installed; comparing contents rather than
# dates survives a fresh checkout and the CI cache.
cpp-tools:
	@cmp -s $(CLANG_TOOLS_REQUIREMENTS) $(CLANG_TOOLS_DIR)/requirements.txt || { \
		rm -rf $(CLANG_TOOLS_DIR) && \
		python3 -m pip install --quiet --disable-pip-version-check --target $(CLANG_TOOLS_DIR) -r $(CLANG_TOOLS_REQUIREMENTS) && \
		cp $(CLANG_TOOLS_REQUIREMENTS) $(CLANG_TOOLS_DIR)/requirements.txt; }

graph-engine-format: cpp-tools
	git ls-files --cached --others --exclude-standard -- '$(GRAPH_ENGINE_DIR)/*.cpp' '$(GRAPH_ENGINE_DIR)/*.h' 'tests/graph-engine/*.cpp' 'tests/graph-engine/*.h' | xargs $(CLANG_FORMAT) -i

graph-engine-configure:
	$(GRAPH_ENGINE_CMAKE)

graph-engine-build: graph-engine-configure
	cmake --build "$(GRAPH_ENGINE_BUILD)" --config $(GRAPH_ENGINE_CONFIG) --target coordina_graph_engine --parallel $(GRAPH_ENGINE_JOBS)

graph-engine-test: graph-engine-configure
	cmake --build "$(GRAPH_ENGINE_BUILD)" --config $(GRAPH_ENGINE_CONFIG) --parallel $(GRAPH_ENGINE_JOBS)
	ctest --test-dir "$(GRAPH_ENGINE_BUILD)" -C $(GRAPH_ENGINE_CONFIG) --output-on-failure

graph-engine-sanitize:
	cmake -S "$(GRAPH_ENGINE_DIR)" -B "$(GRAPH_ENGINE_SANITIZE_BUILD)" $(GRAPH_ENGINE_GENERATOR_ARGS) -DCMAKE_BUILD_TYPE=Debug -DBUILD_TESTING=ON -DCOORDINA_GRAPH_SANITIZE=ON
	cmake --build "$(GRAPH_ENGINE_SANITIZE_BUILD)" --config Debug --parallel $(GRAPH_ENGINE_JOBS)
	cmake -E env ASAN_OPTIONS=detect_leaks=1:abort_on_error=1 UBSAN_OPTIONS=print_stacktrace=1 ctest --test-dir "$(GRAPH_ENGINE_SANITIZE_BUILD)" -C Debug --output-on-failure

graph-engine-abi: graph-engine-configure
	cmake --build "$(GRAPH_ENGINE_BUILD)" --config $(GRAPH_ENGINE_CONFIG) --target graph_engine_abi_update --parallel $(GRAPH_ENGINE_JOBS)

graph-engine-abi-check: graph-engine-configure
	cmake --build "$(GRAPH_ENGINE_BUILD)" --config $(GRAPH_ENGINE_CONFIG) --target abi_layout --parallel $(GRAPH_ENGINE_JOBS)
	ctest --test-dir "$(GRAPH_ENGINE_BUILD)" -C $(GRAPH_ENGINE_CONFIG) -L abi --output-on-failure

# Apply benchmark sizes even if another goal already configured this build.
graph-engine-benchmark:
	$(GRAPH_ENGINE_CMAKE)
	cmake --build "$(GRAPH_ENGINE_BUILD)" --config $(GRAPH_ENGINE_CONFIG) --target graph_engine_benchmark --parallel $(GRAPH_ENGINE_JOBS)

graph-engine-lab: graph-engine-configure
	cmake --build "$(GRAPH_ENGINE_BUILD)" --config $(GRAPH_ENGINE_CONFIG) --target graph_engine_lab --parallel $(GRAPH_ENGINE_JOBS)

# Reuse the benchmark target without starting a nested make process.
graph-engine-benchmark-smoke: sizes = 100 500 1000
graph-engine-benchmark-smoke: graph-engine-benchmark

api: api-migrate
	dotnet run --project $(API_PROJECT) --urls $(API_URL)

api-watch: api-migrate
	dotnet watch --project $(API_PROJECT) --urls $(API_URL)

api-restore:
	dotnet restore $(SOLUTION) -m:1

api-tools:
	dotnet tool restore

api-build: api-restore
	dotnet build $(SOLUTION) --configuration Release --no-restore -m:1

api-format: api-restore
	dotnet format $(SOLUTION) --no-restore

api-format-check: api-restore
	dotnet format $(SOLUTION) --no-restore --verify-no-changes

api-test: api-restore docker-test-up
	dotnet test $(SOLUTION) --configuration Release --no-restore -m:1 --collect:"XPlat Code Coverage"

api-test-unit: api-restore
	dotnet test $(API_UNIT_TEST_PROJECT) --configuration Release --no-restore -m:1

api-test-integration: api-restore docker-test-up
	dotnet test $(API_INTEGRATION_TEST_PROJECT) --configuration Release --no-restore -m:1

api-migrations-check: api-restore api-tools
	dotnet tool run dotnet-ef migrations has-pending-model-changes --project $(API_PROJECT)

api-migration: api-restore api-tools
	dotnet tool run dotnet-ef migrations add $(name) --project $(API_PROJECT) --output-dir core/Persistence/Migrations --namespace Coordina.Api.Core.Persistence.Migrations

api-migrate: api-restore api-tools
	dotnet tool run dotnet-ef database update --project $(API_PROJECT)

web:
	pnpm --dir $(WEB_DIR) dev

web-build:
	pnpm --dir $(WEB_DIR) build

web-format:
	pnpm --dir $(WEB_DIR) format

web-format-check:
	pnpm --dir $(WEB_DIR) format:check

web-lint:
	pnpm --dir $(WEB_DIR) lint

web-test:
	pnpm --dir $(WEB_DIR) test

# Playwright starts the API with e2e-api.
web-e2e:
	pnpm --dir $(WEB_DIR) e2e $(args)

# A new, migrated database on the test server for each run.
e2e-db: docker-test-up api-restore api-tools
	$(DOCKER_COMPOSE_TEST) exec -T db-test dropdb --username coordina_test --force --if-exists $(E2E_DATABASE)
	$(E2E_ENV) dotnet tool run dotnet-ef database update --project $(API_PROJECT)

e2e-api: e2e-db
	$(E2E_ENV) dotnet run --project $(API_PROJECT) --urls $(E2E_API_URL)

web-typecheck:
	pnpm --dir $(WEB_DIR) typecheck

docs:
	cd $(DOCS_DIR) && npx mint dev

test: graph-engine-test graph-engine-sanitize graph-engine-benchmark-smoke api-test web-test web-e2e

lint: api-format-check web-contract-check web-typecheck check-all

format: api-format web-format graph-engine-format

format-check: api-format-check web-format-check

quality: format-check lint api-migrations-check test api-build web-build

check:
	$(QUALITY) check

check-all:
	$(QUALITY) check --all

check-staged:
	$(QUALITY) check --staged

affected:
	$(QUALITY) affected

verify:
	$(QUALITY) verify $(if $(skip),$(foreach suite,$(skip),--skip $(suite)))

suite:
	$(QUALITY) verify --only $(name)

quality-baseline:
	$(QUALITY) baseline

quality-rules:
	$(QUALITY) rules

quality-test:
	dotnet test $(QUALITY_TEST_PROJECT) --configuration Release -m:1

contract: docker-test-up
	UPDATE_API_CONTRACT=1 dotnet test $(API_INTEGRATION_TEST_PROJECT) --configuration Release -m:1 --filter "FullyQualifiedName~ApiContractTests"
	pnpm --dir $(WEB_DIR) contract

web-contract-check:
	pnpm --dir $(WEB_DIR) contract
	git diff --exit-code -- $(WEB_DIR)/src/types/api-contract.ts || (echo "src/web/src/types/api-contract.ts is out of date. Run 'make contract' and commit the result." && exit 1)

hooks:
	git config core.hooksPath .githooks
	@echo "Hooks enabled: pre-commit runs 'make check-staged', commit-msg checks the message."

dev: docker-up
	$(MAKE) -j2 api-watch web

docker-up:
	$(DOCKER_COMPOSE) up -d --wait

# The antivirus too; see the clamav service in docker/compose.yml.
docker-scan-up:
	$(DOCKER_COMPOSE) --profile scan up -d --wait

docker-down:
	$(DOCKER_COMPOSE) --profile scan down --remove-orphans

docker-logs:
	$(DOCKER_COMPOSE) logs --follow

docker-test-up:
	$(DOCKER_COMPOSE_TEST) up -d --wait

# The data is in memory, so it goes with the container.
docker-test-down:
	$(DOCKER_COMPOSE_TEST) down --remove-orphans

docker-build:
	docker build -f docker/api/Dockerfile -t $(API_IMAGE) .

clean: docker-test-down
	$(DOCKER_COMPOSE) --profile scan down -v --rmi all --remove-orphans

start-api: api
watch-api: api-watch
run-web: web
start-full: docker-up

