<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class LanguageController extends Controller
{
    // Show the manage language Inertia page
    public function managePage(Request $request, $lang = null)
    {
        $langListPath = resource_path('lang/language.json');
        $languages = [];
        if (\Illuminate\Support\Facades\File::exists($langListPath)) {
            $languages = json_decode(\Illuminate\Support\Facades\File::get($langListPath), true);
        }
        $defaultLang = 'en';
        $selectedLang = $defaultLang;
        if ($lang && collect($languages)->pluck('code')->contains($lang)) {
            $selectedLang = $lang;
        }
        $defaultData = [];
        if (\Illuminate\Support\Facades\File::exists(resource_path("lang/{$selectedLang}.json"))) {
            $defaultData = json_decode(\Illuminate\Support\Facades\File::get(resource_path("lang/{$selectedLang}.json")), true);
        }
        return Inertia::render('manage-language', [
            'languages' => $languages,
            'defaultLang' => $selectedLang,
            'defaultData' => $defaultData,
        ]);
    }

    // Load a language file
    public function load(Request $request)
    {
        $langListPath = resource_path('lang/language.json');
        $languages = collect();
        if (\Illuminate\Support\Facades\File::exists($langListPath)) {
            $languages = collect(json_decode(\Illuminate\Support\Facades\File::get($langListPath), true));
        }
        $lang = $request->get('lang', 'en');
        if (!$languages->pluck('code')->contains($lang)) {
            return response()->json(['error' => __('Language not found')], 404);
        }
        $langPath = resource_path("lang/{$lang}.json");
        if (!\Illuminate\Support\Facades\File::exists($langPath)) {
            return response()->json(['error' => __('Language file not found')], 404);
        }
        $data = json_decode(\Illuminate\Support\Facades\File::get($langPath), true);
        return response()->json(['data' => $data]);
    }

    // Add a new language
    public function store(Request $request)
    {
        try {
            $request->validate([
                'code' => 'required|string|max:10',
                'name' => 'required|string|max:100',
                'countryCode' => 'required|string|size:2'
            ]);

            $code = $request->get('code');
            $name = $request->get('name');
            $countryCode = strtoupper($request->get('countryCode'));

            $langListPath = resource_path('lang/language.json');
            $languages = [];
            if (\Illuminate\Support\Facades\File::exists($langListPath)) {
                $languages = json_decode(\Illuminate\Support\Facades\File::get($langListPath), true);
            }

            if (collect($languages)->pluck('code')->contains($code)) {
                return response()->json(['error' => __('Language code already exists')], 400);
            }

            $enPath = resource_path('lang/en.json');
            $newLangPath = resource_path("lang/{$code}.json");
            
            if (\Illuminate\Support\Facades\File::exists($enPath)) {
                \Illuminate\Support\Facades\File::copy($enPath, $newLangPath);
            } else {
                \Illuminate\Support\Facades\File::put($newLangPath, '{}');
            }

            $languages[] = [
                'code' => $code,
                'name' => $name,
                'countryCode' => $countryCode,
                'enabled' => true
            ];

            \Illuminate\Support\Facades\File::put($langListPath, json_encode($languages, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

            return response()->json(['success' => __('Language added successfully')]);
        } catch (\Exception $e) {
            return response()->json(['error' => __('Failed to add language: ') . $e->getMessage()], 500);
        }
    }

    // Save a language file
    public function save(Request $request)
    {
        try {
            $langListPath = resource_path('lang/language.json');
            $languages = collect();
            if (\Illuminate\Support\Facades\File::exists($langListPath)) {
                $languages = collect(json_decode(\Illuminate\Support\Facades\File::get($langListPath), true));
            }
            $lang = $request->get('lang');
            $data = $request->get('data');
            if (!$lang || !is_array($data) || !$languages->pluck('code')->contains($lang)) {
                if ($request->expectsJson()) {
                    return response()->json(['error' => __('Invalid request')], 400);
                }
                return redirect()->back()->with('error', __('Invalid request'));
            }
            $langPath = resource_path("lang/{$lang}.json");
            if (!\Illuminate\Support\Facades\File::exists($langPath)) {
                if ($request->expectsJson()) {
                    return response()->json(['error' => __('Language file not found')], 404);
                }
                return redirect()->back()->with('error', __('Language file not found'));
            }
            \Illuminate\Support\Facades\File::put($langPath, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            
            if ($request->expectsJson()) {
                return response()->json(['success' => __('Language updated successfully')]);
            }
            return redirect()->back()->with('success', __('Language updated successfully'));
        } catch (\Exception $e) {
            if ($request->expectsJson()) {
                return response()->json(['error' => __('Failed to update language file: ') . $e->getMessage()], 500);
            }
            return redirect()->back()->with('error', __('Failed to update language file: ') . $e->getMessage());
        }
    }

    // Disable language
    public function disable(Request $request)
    {
        try {
            $code = $request->get('code');
            $langListPath = resource_path('lang/language.json');
            
            if (!\Illuminate\Support\Facades\File::exists($langListPath)) {
                return response()->json(['error' => __('Language file not found')], 404);
            }
            
            $languages = json_decode(\Illuminate\Support\Facades\File::get($langListPath), true);
            
            foreach ($languages as &$language) {
                if ($language['code'] === $code) {
                    $language['enabled'] = false;
                    break;
                }
            }
            
            \Illuminate\Support\Facades\File::put($langListPath, json_encode($languages, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            
            return response()->json(['success' => __('Language disabled successfully')]);
        } catch (\Exception $e) {
            return response()->json(['error' => __('Failed to disable language: ') . $e->getMessage()], 500);
        }
    }

    // Enable language
    public function enable(Request $request)
    {
        try {
            $code = $request->get('code');
            $langListPath = resource_path('lang/language.json');
            
            if (!\Illuminate\Support\Facades\File::exists($langListPath)) {
                return response()->json(['error' => __('Language file not found')], 404);
            }
            
            $languages = json_decode(\Illuminate\Support\Facades\File::get($langListPath), true);
            
            foreach ($languages as &$language) {
                if ($language['code'] === $code) {
                    $language['enabled'] = true;
                    break;
                }
            }
            
            \Illuminate\Support\Facades\File::put($langListPath, json_encode($languages, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            
            return response()->json(['success' => __('Language enabled successfully')]);
        } catch (\Exception $e) {
            return response()->json(['error' => __('Failed to enable language: ') . $e->getMessage()], 500);
        }
    }

    // Delete language
    public function destroy(Request $request)
    {
        try {
            $code = $request->get('code');
            
            if ($code === 'en') {
                return response()->json(['error' => __('Cannot delete English language')], 400);
            }
            
            $langListPath = resource_path('lang/language.json');
            $langFilePath = resource_path("lang/{$code}.json");
            
            if (!\Illuminate\Support\Facades\File::exists($langListPath)) {
                return response()->json(['error' => __('Language file not found')], 404);
            }
            
            // Reset users with deleted language to English
            $affectedUsers = \App\Models\User::where('lang', $code)->update(['lang' => 'en']);
            
            $languages = json_decode(\Illuminate\Support\Facades\File::get($langListPath), true);
            $languages = array_filter($languages, function($lang) use ($code) {
                return $lang['code'] !== $code;
            });
            
            \Illuminate\Support\Facades\File::put($langListPath, json_encode(array_values($languages), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            
            if (\Illuminate\Support\Facades\File::exists($langFilePath)) {
                \Illuminate\Support\Facades\File::delete($langFilePath);
            }
            
            $message = __('Language deleted successfully');
            if ($affectedUsers > 0) {
                $message .= '. ' . $affectedUsers . ' ' . __('users reset to English');
            }
            
            return response()->json(['success' => $message]);
        } catch (\Exception $e) {
            return response()->json(['error' => __('Failed to delete language: ') . $e->getMessage()], 500);
        }
    }
} 