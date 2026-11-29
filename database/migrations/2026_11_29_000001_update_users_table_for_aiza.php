<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('pseudo', 30)->nullable()->unique()->after('id');
            $table->string('avatar')->nullable();
            $table->timestamp('first_login_at')->nullable();

            // Partage de position
            $table->boolean('is_sharing')->default(false);
            $table->decimal('last_lat', 10, 7)->nullable();
            $table->decimal('last_lng', 10, 7)->nullable();
            $table->float('last_accuracy')->nullable();
            $table->timestamp('last_located_at')->nullable();
        });

        // Pas de nom complet : on supprime la colonne "name"
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('name');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('name')->nullable();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['pseudo']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'pseudo',
                'avatar',
                'first_login_at',
                'is_sharing',
                'last_lat',
                'last_lng',
                'last_accuracy',
                'last_located_at',
            ]);
        });
    }
};