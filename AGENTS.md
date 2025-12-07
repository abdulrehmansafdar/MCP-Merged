# Agent Guidelines for SPM Backend

## Commands

- Install dependencies: `bun install`
- Build: `bun run build`
- Start dev: `bun run start:dev`

## Code Style

- Use single quotes and trailing commas (Prettier config)
- TypeScript strict mode with ES2023 target
- Import order: @nestjs modules, external libraries, relative imports with .js extensions
- Use camelCase for variables/functions, PascalCase for classes/DTOs/interfaces
- File naming: kebab-case for files, match class names for services/controllers
- DTOs use class-validator decorators (@IsString, @IsEmail, @IsOptional, etc.)
- Error handling: Use NestJS exceptions (NotFoundException, ConflictException, etc.)
- Type definitions: Use interfaces/types for complex objects, sanitize sensitive data
- Services: Inject dependencies via constructor, use async/await consistently
- Controllers: Use decorators (@Post, @Get, @Body, @Query), return Promise types. Also note that static endpoints should come before the dynamic endpoints in the file (e.g. @Get('/users') should be before @Get('/users/:id' or @Get(":email") should be before @Get("all").
